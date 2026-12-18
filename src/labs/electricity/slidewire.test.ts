import { describe, it, expect } from 'vitest';
import { CATALOG, type ComponentType } from './catalog';
import { solveCircuit } from './solver';
import type { PlacedComponent, Wire } from './benchStore';

let counter = 0;

function part(type: ComponentType, values: Record<string, number> = {}): PlacedComponent {
  const defaults = Object.fromEntries(CATALOG[type].props.map((p) => [p.key, p.default]));
  return {
    id: `${type}-${counter++}`, type, x: 0, y: 0,
    values: { ...defaults, ...values }, closed: false, blown: false,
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

describe('the wire on a metre rule', () => {
  it('works as a potential divider: the contact at 25 cm gives a quarter of the voltage', () => {
    const cell = part('battery', { voltage: 3, internalResistance: 0.001 });
    const w = part('slidewire', { length: 1, position: 0.25 });
    const vm = part('voltmeter', { range: 3 });
    const wires = [
      wire(cell, 'pos', w, 'b'), wire(w, 'a', cell, 'neg'),
      wire(vm, 'pos', w, 'j'), wire(vm, 'neg', w, 'a'),
    ];
    const res = solveCircuit([cell, w, vm], wires);
    expect(res.byId[vm.id].reading).toBeCloseTo(0.75, 2);
  });

  it('the whole wire has the resistance ρL/A when the contact is not used', () => {
    const cell = part('battery', { voltage: 1.5, internalResistance: 0.001 });
    const w = part('slidewire', { length: 1, diameter: 0.0003 });
    const am = part('ammeter', { range: 1 });
    const wires = [wire(cell, 'pos', w, 'a'), wire(w, 'b', am, 'pos'), wire(am, 'neg', cell, 'neg')];
    const res = solveCircuit([cell, w, am], wires);
    // R = 4.9e-7 x 1 / (π x 0.00015²) = 6.932 Ω, plus the ammeter 0.1 Ω and the cell 0.001 Ω
    expect(res.byId[am.id].reading).toBeCloseTo(1.5 / 7.0331, 3);
  });

  it('a longer length between A and the contact lets less current flow', () => {
    const current = (x: number) => {
      const cell = part('battery', { voltage: 1.5, internalResistance: 0.001 });
      const w = part('slidewire', { length: 1, position: x });
      const am = part('ammeter', { range: 1 });
      const wires = [wire(cell, 'pos', w, 'a'), wire(w, 'j', am, 'pos'), wire(am, 'neg', cell, 'neg')];
      return solveCircuit([cell, w, am], wires).byId[am.id].reading;
    };
    expect(current(0.2)).toBeGreaterThan(current(0.6));
    expect(current(0.6)).toBeGreaterThan(current(1.0));
  });
});