import { describe, it, expect } from 'vitest';
import {
  BULB_X, RESISTIVITY_AREA, bulbFilamentTruth, bulbRun, resistivityRun,
} from './truth';

describe('the resistivity circuit', () => {
  it('gives V/I = ρ l / A for every length', () => {
    for (const l of [0.2, 0.5, 1.0]) {
      const { I, V } = resistivityRun(4.9e-7, l);
      expect(V / I).toBeCloseTo((4.9e-7 * l) / RESISTIVITY_AREA, 2);
    }
  });

  it('keeps the meters within their ranges', () => {
    for (const l of [0.1, 0.6, 1.2]) {
      const { I, V } = resistivityRun(1.2e-6, l);
      expect(I).toBeLessThan(1);
      expect(V).toBeLessThan(3);
    }
  });
});

describe('the bulb filament circuit', () => {
  it('gives more voltage and more current as the contact moves along the wire', () => {
    const a = bulbRun(0.3, 0.2);
    const b = bulbRun(0.3, 0.6);
    expect(a.I).toBeGreaterThan(0);
    expect(b.V).toBeGreaterThan(a.V);
    expect(b.I).toBeGreaterThan(a.I);
  });

  it('keeps the meters within their ranges for the guide’s values of x', () => {
    for (const x of BULB_X) {
      for (const rc of [0.15, 0.4]) {
        const { I, V } = bulbRun(rc, x);
        expect(I).toBeLessThan(1);
        expect(V).toBeLessThan(3);
      }
    }
  });

  it('has a sensible examiner’s value for every bulb', () => {
    for (const rc of [0.15, 0.25, 0.3, 0.4]) {
      const t = bulbFilamentTruth({ bulb: rc });
      expect(Number.isFinite(t)).toBe(true);
      expect(t).toBeGreaterThan(0.2);
      expect(t).toBeLessThan(10);
    }
  });
});