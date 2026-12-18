import { describe, it, expect } from 'vitest';
import { CATALOG, type ComponentType } from './catalog';
import {
  solveCircuit, ldrResistance, thermistorResistance, wireResistance,
} from './solver';
import { formatValue, formatReading } from '../../shared/units';
import type { PlacedComponent, Wire } from './benchStore';

let counter = 0;

function part(
  type: ComponentType,
  values: Record<string, number> = {},
  extra: Partial<PlacedComponent> = {}
): PlacedComponent {
  const defaults = Object.fromEntries(CATALOG[type].props.map((p) => [p.key, p.default]));
  return {
    id: `${type}-${counter++}`, type, x: 0, y: 0,
    values: { ...defaults, ...values }, closed: false, blown: false, ...extra,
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

describe('basic circuits', () => {
  it('series circuit: I = EMF / (r + R + ammeter)', () => {
    const cell = part('battery');
    const sw = part('switch', {}, { closed: true });
    const am = part('ammeter');
    const r = part('resistor', { resistance: 10 });
    const wires = [
      wire(cell, 'pos', sw, 'a'), wire(sw, 'b', am, 'pos'),
      wire(am, 'neg', r, 'a'), wire(r, 'b', cell, 'neg'),
    ];
    const res = solveCircuit([cell, sw, am, r], wires);
    expect(res.byId[am.id].reading).toBeCloseTo(1.5 / 10.6, 5);
  });

  it('an open switch stops the current', () => {
    const cell = part('battery');
    const sw = part('switch');
    const am = part('ammeter');
    const r = part('resistor', { resistance: 10 });
    const wires = [
      wire(cell, 'pos', sw, 'a'), wire(sw, 'b', am, 'pos'),
      wire(am, 'neg', r, 'a'), wire(r, 'b', cell, 'neg'),
    ];
    const res = solveCircuit([cell, sw, am, r], wires);
    expect(res.byId[am.id].reading).toBeCloseTo(0, 9);
  });

  it('a voltmeter across a resistor reads its voltage and loads it slightly', () => {
    const cell = part('battery');
    const am = part('ammeter');
    const r = part('resistor', { resistance: 10 });
    const vm = part('voltmeter');
    const wires = [
      wire(cell, 'pos', am, 'pos'), wire(am, 'neg', r, 'a'), wire(r, 'b', cell, 'neg'),
      wire(vm, 'pos', r, 'a'), wire(vm, 'neg', r, 'b'),
    ];
    const res = solveCircuit([cell, am, r, vm], wires);
    expect(res.byId[am.id].reading).toBeCloseTo(0.1416, 3);
    expect(res.byId[vm.id].reading).toBeCloseTo(1.415, 3);
  });
});

describe('networks', () => {
  it('parallel resistors share current in inverse proportion to resistance', () => {
    const cell = part('battery', { voltage: 6, internalResistance: 0.001 });
    const r1 = part('resistor', { resistance: 100 });
    const r2 = part('resistor', { resistance: 300 });
    const wires = [
      wire(cell, 'pos', r1, 'a'), wire(cell, 'pos', r2, 'a'),
      wire(r1, 'b', cell, 'neg'), wire(r2, 'b', cell, 'neg'),
    ];
    const res = solveCircuit([cell, r1, r2], wires);
    expect(res.byId[r1.id].current).toBeCloseTo(0.06, 3);
    expect(res.byId[r2.id].current).toBeCloseTo(0.02, 3);
  });

  it('potential divider: 9 V across 1 kΩ and 2 kΩ gives 6 V on the 2 kΩ', () => {
    const cell = part('battery', { voltage: 9, internalResistance: 0.001 });
    const r1 = part('resistor', { resistance: 1000 });
    const r2 = part('resistor', { resistance: 2000 });
    const wires = [
      wire(cell, 'pos', r1, 'a'), wire(r1, 'b', r2, 'a'), wire(r2, 'b', cell, 'neg'),
    ];
    const res = solveCircuit([cell, r1, r2], wires);
    expect(res.byId[r2.id].voltage).toBeCloseTo(6, 2);
  });

  it('a voltmeter wrongly placed in series lets almost no current flow', () => {
    const cell = part('battery', { voltage: 1.5 });
    const vm = part('voltmeter');
    const am = part('ammeter');
    const r = part('resistor', { resistance: 10 });
    const wires = [
      wire(cell, 'pos', vm, 'pos'), wire(vm, 'neg', am, 'pos'),
      wire(am, 'neg', r, 'a'), wire(r, 'b', cell, 'neg'),
    ];
    const res = solveCircuit([cell, vm, am, r], wires);
    expect(Math.abs(res.byId[am.id].reading)).toBeLessThan(0.001);
  });

  it('a rheostat changes the current: 10 Ω at half, 20 Ω at full', () => {
    const reading = (position: number) => {
      const cell = part('battery', { voltage: 6, internalResistance: 0.001 });
      const rh = part('rheostat', { maxResistance: 20, position });
      const am = part('ammeter');
      const wires = [
        wire(cell, 'pos', rh, 'a'), wire(rh, 'slider', am, 'pos'), wire(am, 'neg', cell, 'neg'),
      ];
      return solveCircuit([cell, rh, am], wires).byId[am.id].reading;
    };
    expect(reading(0.5)).toBeCloseTo(6 / 10.101, 3);
    expect(reading(1)).toBeCloseTo(6 / 20.101, 3);
    expect(reading(0.5)).toBeGreaterThan(reading(1));
  });
});

describe('wrong connections', () => {
  it('an ammeter connected backwards reads negative and warns', () => {
    const cell = part('battery');
    const am = part('ammeter');
    const r = part('resistor', { resistance: 10 });
    const wires = [
      wire(cell, 'pos', am, 'neg'), wire(am, 'pos', r, 'a'), wire(r, 'b', cell, 'neg'),
    ];
    const res = solveCircuit([cell, am, r], wires);
    expect(res.byId[am.id].reading).toBeLessThan(0);
    expect(res.warnings.some((w) => w.includes('wrong way round'))).toBe(true);
  });

  it('a wire straight across a cell is a short circuit and warns', () => {
    const cell = part('battery');
    const res = solveCircuit([cell], [wire(cell, 'pos', cell, 'neg')]);
    expect(res.byId[cell.id].current).toBeCloseTo(3, 3);
    expect(res.warnings.some((w) => w.includes('short circuit'))).toBe(true);
  });

  it('parts that are not connected do not crash the solver', () => {
    const res = solveCircuit([part('resistor'), part('bulb'), part('ldr')], []);
    expect(res.warnings.length).toBe(0);
  });
});

describe('bulb', () => {
  function bulbCircuit(emf: number) {
    const cell = part('battery', { voltage: emf });
    const bulb = part('bulb');
    const res = solveCircuit(
      [cell, bulb], [wire(cell, 'pos', bulb, 'a'), wire(bulb, 'b', cell, 'neg')]
    );
    return { res, bulb };
  }

  it('glows dimly on a single 1.5 V cell', () => {
    const { res, bulb } = bulbCircuit(1.5);
    expect(res.byId[bulb.id].glow).toBeGreaterThan(0.2);
    expect(res.byId[bulb.id].glow).toBeLessThan(0.6);
  });

  it('glows at about full brightness on 3 V without blowing', () => {
    const { res, bulb } = bulbCircuit(3);
    expect(res.byId[bulb.id].glow).toBeGreaterThan(1);
    expect(res.byId[bulb.id].glow).toBeLessThan(1.5);
    expect(res.blowIds).not.toContain(bulb.id);
  });

  it('blows on 6 V', () => {
    const { res, bulb } = bulbCircuit(6);
    expect(res.blowIds).toContain(bulb.id);
  });

  it('a blown bulb is an open circuit', () => {
    const cell = part('battery');
    const am = part('ammeter');
    const bulb = part('bulb', {}, { blown: true });
    const wires = [
      wire(cell, 'pos', am, 'pos'), wire(am, 'neg', bulb, 'a'), wire(bulb, 'b', cell, 'neg'),
    ];
    const res = solveCircuit([cell, am, bulb], wires);
    expect(res.byId[am.id].reading).toBeCloseTo(0, 9);
    expect(res.warnings.some((w) => w.includes('blown'))).toBe(true);
  });
});

describe('fuse', () => {
  function fuseCircuit(rated: number, load: number) {
    const cell = part('battery', { internalResistance: 0.001 });
    const fuse = part('fuse', { ratedCurrent: rated });
    const r = part('resistor', { resistance: load });
    const res = solveCircuit(
      [cell, fuse, r],
      [wire(cell, 'pos', fuse, 'a'), wire(fuse, 'b', r, 'a'), wire(r, 'b', cell, 'neg')]
    );
    return { res, fuse };
  }

  it('blows when the current is far above its rating', () => {
    const { res, fuse } = fuseCircuit(0.1, 1);
    expect(res.blowIds).toContain(fuse.id);
  });

  it('survives a normal current', () => {
    const { res, fuse } = fuseCircuit(2, 10);
    expect(res.blowIds).not.toContain(fuse.id);
  });
});

describe('sensors and resistance wire', () => {
  it('LDR resistance falls as light increases', () => {
    expect(ldrResistance(10)).toBeCloseTo(10000, 0);
    expect(ldrResistance(100)).toBeCloseTo(1584.9, 0);
    expect(ldrResistance(100)).toBeLessThan(ldrResistance(10));
  });

  it('thermistor resistance falls as temperature rises', () => {
    expect(thermistorResistance(25)).toBeCloseTo(10000, 3);
    expect(thermistorResistance(100)).toBeGreaterThan(650);
    expect(thermistorResistance(100)).toBeLessThan(750);
  });

  it('resistance wire: R = ρL / A, about 6.93 Ω for 1 m of 0.3 mm wire', () => {
    expect(wireResistance(1, 0.0003)).toBeCloseTo(6.93, 2);
    expect(wireResistance(2, 0.0003)).toBeCloseTo(2 * wireResistance(1, 0.0003), 6);
  });
});

describe('galvanometer', () => {
  const make = (reversed: boolean) => {
    const cell = part('battery');
    const g = part('galvanometer');
    const r = part('resistor', { resistance: 15000 });
    const wires = reversed
      ? [wire(cell, 'pos', g, 'neg'), wire(g, 'pos', r, 'a'), wire(r, 'b', cell, 'neg')]
      : [wire(cell, 'pos', g, 'pos'), wire(g, 'neg', r, 'a'), wire(r, 'b', cell, 'neg')];
    return solveCircuit([cell, g, r], wires).byId[g.id];
  };

  it('reads near full scale one way', () => {
    expect(make(false).reading).toBeCloseTo(1.5 / 15050.5, 7);
    expect(make(false).fraction).toBeGreaterThan(0.9);
  });

  it('the needle swings the other side of centre when reversed', () => {
    expect(make(true).fraction).toBeLessThan(0.1);
  });
});

describe('units', () => {
  it('chooses sensible units', () => {
    expect(formatValue(4700, 'resistance')).toBe('4.7 kΩ');
    expect(formatValue(0.3, 'current')).toBe('300 mA');
    expect(formatValue(1.5, 'voltage')).toBe('1.5 V');
    expect(formatValue(0.0003, 'length')).toBe('0.3 mm');
  });

  it('formats meter readings in the unit of their range', () => {
    expect(formatReading(0.141643, 1, 'current')).toBe('0.142 A');
    expect(formatReading(1e-12, 1, 'current')).toBe('0 A');
  });
});