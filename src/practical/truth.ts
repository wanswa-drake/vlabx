import { CATALOG, type ComponentType } from '../labs/electricity/catalog';
import { solveCircuit } from '../labs/electricity/solver';
import type { PlacedComponent, Wire } from '../labs/electricity/benchStore';
import { linearFit } from '../labbook/stats';

let counter = 0;

function part(type: ComponentType, values: Record<string, number> = {}, closed = false): PlacedComponent {
  const defaults = Object.fromEntries(CATALOG[type].props.map((p) => [p.key, p.default]));
  return {
    id: `${type}-${counter++}`, type, x: 0, y: 0,
    values: { ...defaults, ...values }, closed, blown: false,
  };
}

function wire(a: PlacedComponent, pa: string, b: PlacedComponent, pb: string): Wire {
  return {
    id: `wire-${counter++}`,
    from: { componentId: a.id, portId: pa },
    to: { componentId: b.id, portId: pb },
    color: '#000000',
  };
}

// ---- Bulb filament (guide: worked scientific investigation 3) ----
export const SWG28_DIAMETER = 0.000376; // 0.376 mm
export const BULB_X = [0.2, 0.3, 0.4, 0.5, 0.6]; // the values of x in the guide's procedure

// One reading of the circuit: the bulb and ammeter sit across the part of the wire
// between A and the sliding contact, and the voltmeter is across the bulb
export function bulbRun(ratedCurrent: number, x: number): { I: number; V: number } {
  const cell = part('battery', { voltage: 3, internalResistance: 1 });
  const sw = part('switch', {}, true);
  const am = part('ammeter', { range: 1 });
  const vm = part('voltmeter', { range: 3 });
  const bulb = part('bulb', { ratedVoltage: 2.5, ratedCurrent });
  const w = part('slidewire', { length: 1, position: x, diameter: SWG28_DIAMETER });
  const wires = [
    wire(cell, 'pos', sw, 'a'), wire(sw, 'b', w, 'b'), wire(w, 'a', cell, 'neg'),
    wire(am, 'pos', w, 'j'), wire(am, 'neg', bulb, 'b'), wire(bulb, 'a', w, 'a'),
    wire(vm, 'pos', bulb, 'b'), wire(vm, 'neg', bulb, 'a'),
  ];
  const res = solveCircuit([cell, sw, am, vm, bulb, w], wires);
  return { I: res.byId[am.id].reading, V: res.byId[vm.id].reading };
}

// The examiner's value: the slope of 1/I against 1/V for the guide's five values of x
export function bulbFilamentTruth(secrets: Record<string, number>): number {
  const pts = BULB_X.map((x) => {
    const { I, V } = bulbRun(secrets.bulb, x);
    return { x: 1 / V, y: 1 / I };
  });
  const fit = linearFit(pts.map((p) => p.x), pts.map((p) => p.y));
  return fit ? fit.slope : NaN;
}

// ---- Resistivity of a wire (guide: trial scenario 3) ----
export const RESISTIVITY_AREA = 2.04e-7; // cross-section given in the hint
export const RESISTIVITY_DIAMETER = Math.sqrt((4 * RESISTIVITY_AREA) / Math.PI);

export function resistivityRun(rho: number, l: number): { I: number; V: number } {
  const cell = part('battery', { voltage: 1.5, internalResistance: 0.5 });
  const sw = part('switch', {}, true);
  const r2 = part('resistor', { resistance: 2 });
  const w = part('slidewire', { length: 1.2, position: l, diameter: RESISTIVITY_DIAMETER, resistivity: rho });
  const am = part('ammeter', { range: 1 });
  const vm = part('voltmeter', { range: 3 });
  const wires = [
    wire(cell, 'pos', sw, 'a'), wire(sw, 'b', r2, 'a'), wire(r2, 'b', w, 'a'),
    wire(w, 'j', am, 'pos'), wire(am, 'neg', cell, 'neg'),
    wire(vm, 'pos', w, 'a'), wire(vm, 'neg', w, 'j'),
  ];
  const res = solveCircuit([cell, sw, r2, w, am, vm], wires);
  return { I: res.byId[am.id].reading, V: res.byId[vm.id].reading };
}