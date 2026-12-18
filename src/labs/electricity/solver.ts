import { CATALOG } from './catalog';
import { formatValue } from '../../shared/units';
import type { PlacedComponent, Wire } from './benchStore';

export interface ComponentResult {
  voltage: number;  // volts across the component (first terminal minus second)
  current: number;  // amps through it (first terminal to second)
  power: number;    // watts
  reading: number;  // meters: signed reading
  fraction: number; // meters: needle position, 0 to 1
  glow: number;     // bulbs: power / rated power
}

export interface CircuitResult {
  byId: Record<string, ComponentResult>;
  warnings: string[];
  blowIds: string[]; // bulbs and fuses that fail in this solution
}

const R_MIN = 0.001;         // smallest resistance we allow (ohms)
const BLOW_RATIO = 1.5;      // a bulb blows above 1.5 x its rated voltage
const FUSE_RATIO = 1.5;      // a fuse blows above 1.5 x its rated current
const FUSE_R = 0.05;         // resistance of a healthy fuse (ohms)
const RHO_CONSTANTAN = 4.9e-7; // resistivity of resistance wire (ohm metres)

// Light-dependent resistor: about 10 kΩ at 10 lux, falling as light increases
export const ldrResistance = (lux: number) =>
  10000 * Math.pow(10 / Math.max(lux, 0.1), 0.8);

// NTC thermistor: 10 kΩ at 25 °C, B = 3950 K
export const thermistorResistance = (celsius: number) =>
  10000 * Math.exp(3950 * (1 / (celsius + 273.15) - 1 / 298.15));

// Resistance wire: R = ρ L / A
export const wireResistance = (length: number, diameter: number, rho: number = RHO_CONSTANTAN) =>
  (rho * length) / (Math.PI * (diameter / 2) ** 2);

// Parts that behave as a plain resistance between their two terminals
function twoTerminalResistance(c: PlacedComponent): number | null {
  const v = c.values;
  switch (c.type) {
    case 'resistor': return Math.max(v.resistance, R_MIN);
    case 'ldr': return Math.max(ldrResistance(v.light), R_MIN);
    case 'thermistor': return Math.max(thermistorResistance(v.temperature), R_MIN);
    case 'resistancewire': return Math.max(wireResistance(v.length, v.diameter), R_MIN);
    case 'fuse': return c.blown ? null : FUSE_R;
    default: return null;
  }
}

// The two parts of a wire on a metre rule, either side of the sliding contact
function slideWireParts(v: Record<string, number>) {
  const x = Math.min(Math.max(v.position, 0), v.length);
  const r1 = Math.max(wireResistance(x, v.diameter, v.resistivity), R_MIN);
  const r2 = Math.max(wireResistance(v.length - x, v.diameter, v.resistivity), R_MIN);
  return { r1, r2 };
}

interface Branch { a: number; b: number; g: number; j: number; }
// current leaving node a through the branch = g * (Va - Vb) + j

function makeUnionFind(n: number) {
  const parent = Array.from({ length: n }, (_, i) => i);
  const find = (x: number): number => {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  };
  const union = (a: number, b: number) => {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent[ra] = rb;
  };
  return { find, union };
}

function gaussSolve(A: number[][], b: number[]): number[] {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let col = 0; col < n; col++) {
    let piv = col;
    for (let r = col + 1; r < n; r++) {
      if (Math.abs(M[r][col]) > Math.abs(M[piv][col])) piv = r;
    }
    if (Math.abs(M[piv][col]) < 1e-300) continue;
    [M[col], M[piv]] = [M[piv], M[col]];
    for (let r = col + 1; r < n; r++) {
      const f = M[r][col] / M[col][col];
      if (f === 0) continue;
      for (let c = col; c <= n; c++) M[r][c] -= f * M[col][c];
    }
  }
  const x = new Array<number>(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let s = M[i][n];
    for (let c = i + 1; c < n; c++) s -= M[i][c] * x[c];
    x[i] = Math.abs(M[i][i]) < 1e-300 ? 0 : s / M[i][i];
  }
  return x;
}

// Node analysis: returns the voltage of every node that has a branch attached
function solveNodes(branches: Branch[]): Map<number, number> {
  const nodeSet = new Set<number>();
  for (const br of branches) {
    nodeSet.add(br.a);
    nodeSet.add(br.b);
  }
  const list = [...nodeSet];
  const idx = new Map<number, number>();
  list.forEach((n, i) => idx.set(n, i));

  // Each separate piece of circuit gets one reference node (0 V)
  const uf = makeUnionFind(list.length);
  for (const br of branches) uf.union(idx.get(br.a)!, idx.get(br.b)!);
  const seen = new Set<number>();
  const unknown = new Map<number, number>();
  let m = 0;
  for (let i = 0; i < list.length; i++) {
    const root = uf.find(i);
    if (!seen.has(root)) seen.add(root);
    else unknown.set(i, m++);
  }

  const A = Array.from({ length: m }, () => new Array<number>(m).fill(0));
  const z = new Array<number>(m).fill(0);
  for (const br of branches) {
    const ia = unknown.get(idx.get(br.a)!);
    const ib = unknown.get(idx.get(br.b)!);
    if (ia !== undefined) { A[ia][ia] += br.g; z[ia] -= br.j; }
    if (ib !== undefined) { A[ib][ib] += br.g; z[ib] += br.j; }
    if (ia !== undefined && ib !== undefined) {
      A[ia][ib] -= br.g;
      A[ib][ia] -= br.g;
    }
  }

  const x = gaussSolve(A, z);
  const volts = new Map<number, number>();
  list.forEach((n, i) => {
    const u = unknown.get(i);
    volts.set(n, u === undefined ? 0 : x[u]);
  });
  return volts;
}

function compute(components: PlacedComponent[], wires: Wire[]): CircuitResult {
  // 1. Merge terminals joined by wires (or a closed switch) into nodes
  const portIndex = new Map<string, number>();
  for (const c of components) {
    for (const p of CATALOG[c.type].ports) portIndex.set(`${c.id}:${p.id}`, portIndex.size);
  }
  const uf = makeUnionFind(portIndex.size);
  for (const w of wires) {
    const a = portIndex.get(`${w.from.componentId}:${w.from.portId}`);
    const b = portIndex.get(`${w.to.componentId}:${w.to.portId}`);
    if (a !== undefined && b !== undefined) uf.union(a, b);
  }
  for (const c of components) {
    if (c.type === 'switch' && c.closed) {
      uf.union(portIndex.get(`${c.id}:a`)!, portIndex.get(`${c.id}:b`)!);
    }
  }
  const nodeOf = (c: PlacedComponent, portId: string) =>
    uf.find(portIndex.get(`${c.id}:${portId}`)!);

  // 2. Bulb resistance depends on temperature, so we iterate
  const bulbs = components.filter((c) => c.type === 'bulb' && !c.blown);
  const bulbR = new Map<string, number>();
  for (const b of bulbs) bulbR.set(b.id, b.values.ratedVoltage / b.values.ratedCurrent);

  const buildBranches = (): Branch[] => {
    const out: Branch[] = [];
    for (const c of components) {
      const v = c.values;
      const rTwo = twoTerminalResistance(c);
      if (rTwo !== null) {
        out.push({ a: nodeOf(c, 'a'), b: nodeOf(c, 'b'), g: 1 / rTwo, j: 0 });
        continue;
      }
      switch (c.type) {
        case 'battery': {
          const g = 1 / Math.max(v.internalResistance, R_MIN);
          out.push({ a: nodeOf(c, 'pos'), b: nodeOf(c, 'neg'), g, j: -v.voltage * g });
          break;
        }
        case 'rheostat': {
          const r1 = Math.max(v.position * v.maxResistance, R_MIN);
          const r2 = Math.max((1 - v.position) * v.maxResistance, R_MIN);
          out.push({ a: nodeOf(c, 'a'), b: nodeOf(c, 'slider'), g: 1 / r1, j: 0 });
          out.push({ a: nodeOf(c, 'slider'), b: nodeOf(c, 'b'), g: 1 / r2, j: 0 });
          break;
        }
        case 'slidewire': {
          const { r1, r2 } = slideWireParts(v);
          out.push({ a: nodeOf(c, 'a'), b: nodeOf(c, 'j'), g: 1 / r1, j: 0 });
          out.push({ a: nodeOf(c, 'j'), b: nodeOf(c, 'b'), g: 1 / r2, j: 0 });
          break;
        }
        case 'bulb':
          if (!c.blown) {
            out.push({ a: nodeOf(c, 'a'), b: nodeOf(c, 'b'), g: 1 / bulbR.get(c.id)!, j: 0 });
          }
          break;
        case 'ammeter':
        case 'voltmeter':
        case 'galvanometer':
          out.push({
            a: nodeOf(c, 'pos'), b: nodeOf(c, 'neg'),
            g: 1 / Math.max(v.internalResistance, R_MIN), j: 0,
          });
          break;
        default:
          break;
      }
    }
    return out;
  };

  const volt = (V: Map<number, number>, n: number) => V.get(n) ?? 0;

  let V = solveNodes(buildBranches());
  for (let iter = 0; iter < 60 && bulbs.length > 0; iter++) {
    let maxChange = 0;
    for (const b of bulbs) {
      const vr = b.values.ratedVoltage;
      const rr = vr / b.values.ratedCurrent;
      const across = Math.abs(volt(V, nodeOf(b, 'a')) - volt(V, nodeOf(b, 'b')));
      // Real filaments roughly follow I ~ V^0.6, so R ~ V^0.4 (cold R is about a tenth of hot R)
      const target = Math.min(Math.max(rr * Math.pow(across / vr, 0.4), rr / 10), rr * 3);
      const old = bulbR.get(b.id)!;
      const next = old + 0.5 * (target - old);
      maxChange = Math.max(maxChange, Math.abs(next - old) / old);
      bulbR.set(b.id, next);
    }
    V = solveNodes(buildBranches());
    if (maxChange < 1e-6) break;
  }

  // 3. Work out what each component is doing
  const byId: Record<string, ComponentResult> = {};
  const blowIds: string[] = [];
  const warnings: string[] = [];

  for (const c of components) {
    const r: ComponentResult = { voltage: 0, current: 0, power: 0, reading: 0, fraction: 0, glow: 0 };
    const v = c.values;
    const name = CATALOG[c.type].name;

    switch (c.type) {
      case 'battery': {
        const g = 1 / Math.max(v.internalResistance, R_MIN);
        r.voltage = volt(V, nodeOf(c, 'pos')) - volt(V, nodeOf(c, 'neg'));
        r.current = (v.voltage - r.voltage) * g;
        r.power = r.voltage * r.current;
        if (r.current > 0.05 && r.voltage < 0.5 * v.voltage) {
          warnings.push(
            `The cell is heavily loaded: its voltage fell to ${formatValue(r.voltage, 'voltage')}. Check for a short circuit.`
          );
        }
        break;
      }
      case 'resistor':
      case 'ldr':
      case 'thermistor':
      case 'resistancewire':
      case 'fuse': {
        if (c.type === 'fuse' && c.blown) {
          warnings.push('A fuse has blown (too much current). Select it and press "Replace fuse".');
          break;
        }
        const rr = twoTerminalResistance(c) ?? R_MIN;
        r.voltage = volt(V, nodeOf(c, 'a')) - volt(V, nodeOf(c, 'b'));
        r.current = r.voltage / rr;
        r.power = r.voltage * r.current;
        if (c.type === 'fuse' && Math.abs(r.current) > v.ratedCurrent * FUSE_RATIO) {
          blowIds.push(c.id);
        }
        break;
      }
      case 'rheostat': {
        r.voltage = volt(V, nodeOf(c, 'a')) - volt(V, nodeOf(c, 'b'));
        r.current =
          (volt(V, nodeOf(c, 'a')) - volt(V, nodeOf(c, 'slider'))) /
          Math.max(v.position * v.maxResistance, R_MIN);
        break;
      }
      case 'slidewire': {
        const { r1 } = slideWireParts(v);
        r.voltage = volt(V, nodeOf(c, 'a')) - volt(V, nodeOf(c, 'j'));
        r.current = r.voltage / r1;
        break;
      }
      case 'bulb': {
        if (c.blown) {
          warnings.push('A bulb has blown (too much voltage). Select it and press "Replace bulb".');
          break;
        }
        r.voltage = volt(V, nodeOf(c, 'a')) - volt(V, nodeOf(c, 'b'));
        r.current = r.voltage / bulbR.get(c.id)!;
        r.power = r.voltage * r.current;
        r.glow = r.power / (v.ratedVoltage * v.ratedCurrent);
        if (Math.abs(r.voltage) / v.ratedVoltage > BLOW_RATIO) blowIds.push(c.id);
        break;
      }
      case 'ammeter':
      case 'voltmeter': {
        const isAmmeter = c.type === 'ammeter';
        const g = 1 / Math.max(v.internalResistance, R_MIN);
        r.voltage = volt(V, nodeOf(c, 'pos')) - volt(V, nodeOf(c, 'neg'));
        r.current = g * r.voltage;
        r.reading = isAmmeter ? r.current : r.voltage;
        r.fraction = r.reading / v.range;
        if (r.fraction < -0.02) {
          warnings.push(`The ${name.toLowerCase()} is connected the wrong way round. Swap its + and − wires.`);
        } else if (r.fraction > 1.02) {
          warnings.push(
            `The ${name.toLowerCase()} reading is beyond its range of ${formatValue(v.range, isAmmeter ? 'current' : 'voltage')}. Increase the range.`
          );
        }
        break;
      }
      case 'galvanometer': {
        const g = 1 / Math.max(v.internalResistance, R_MIN);
        r.voltage = volt(V, nodeOf(c, 'pos')) - volt(V, nodeOf(c, 'neg'));
        r.current = g * r.voltage;
        r.reading = r.current;
        r.fraction = 0.5 + r.reading / (2 * v.range); // centre-zero: 0.5 is the middle
        if (Math.abs(r.reading) > v.range * 1.02) {
          warnings.push(
            `The galvanometer is overloaded: the current is beyond its range of ${formatValue(v.range, 'current')}. Add a protective resistor.`
          );
        }
        break;
      }
      case 'switch':
        break;
    }
    byId[c.id] = r;
  }

  return { byId, warnings: [...new Set(warnings)], blowIds };
}

// The same inputs always give the same answer, so remember the last one
let lastComponents: PlacedComponent[] | null = null;
let lastWires: Wire[] | null = null;
let lastResult: CircuitResult | null = null;

export function solveCircuit(components: PlacedComponent[], wires: Wire[]): CircuitResult {
  if (lastResult && components === lastComponents && wires === lastWires) return lastResult;
  const result = compute(components, wires);
  lastComponents = components;
  lastWires = wires;
  lastResult = result;
  return result;
}