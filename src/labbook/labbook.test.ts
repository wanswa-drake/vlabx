import { describe, it, expect } from 'vitest';
import { evaluateFormula } from './formula';
import { linearFit, niceAxis } from './stats';
import { columnValues, toCsv, formatNumber } from './table';
import type { Column } from './labbookStore';

const none = () => NaN;

describe('formulas', () => {
  it('follows the order of operations', () => {
    expect(evaluateFormula('2+3*4', none)).toBe(14);
    expect(evaluateFormula('(2+3)*4', none)).toBe(20);
    expect(evaluateFormula('-2^2', none)).toBe(-4);
    expect(evaluateFormula('2^3^2', none)).toBe(512);
  });

  it('supports functions and the symbols students type', () => {
    expect(evaluateFormula('sqrt(16)+abs(-3)', none)).toBe(7);
    expect(evaluateFormula('sin(30)', none)).toBeCloseTo(0.5, 10);
    expect(evaluateFormula('2×3', none)).toBe(6);
    expect(evaluateFormula('1e-3*2', none)).toBeCloseTo(0.002, 12);
  });

  it('reads column values', () => {
    const look = (l: string) => ({ A: 12, B: 4 } as Record<string, number>)[l] ?? NaN;
    expect(evaluateFormula('A/B', look)).toBe(3);
    expect(evaluateFormula('A²', (l) => (l === 'A' ? 5 : NaN))).toBe(25);
  });

  it('reports mistakes instead of crashing', () => {
    expect(() => evaluateFormula('2+', none)).toThrow();
    expect(() => evaluateFormula('foo(2)', none)).toThrow();
    expect(() => evaluateFormula('2 $ 3', none)).toThrow();
    expect(() => evaluateFormula('(2+3', none)).toThrow();
  });
});

describe('graph maths', () => {
  it('fits a perfect line exactly', () => {
    const fit = linearFit([1, 2, 3], [2, 4, 6]);
    expect(fit?.slope).toBeCloseTo(2, 10);
    expect(fit?.intercept).toBeCloseTo(0, 10);
    expect(fit?.r2).toBeCloseTo(1, 10);
  });

  it('fits noisy data (worked by hand: slope 1.94, intercept 0.15)', () => {
    const fit = linearFit([1, 2, 3, 4], [2.1, 3.9, 6.2, 7.8]);
    expect(fit?.slope).toBeCloseTo(1.94, 10);
    expect(fit?.intercept).toBeCloseTo(0.15, 10);
    expect(fit?.r2).toBeCloseTo(0.9957, 3);
  });

  it('gives no line for too little data', () => {
    expect(linearFit([1], [2])).toBeNull();
    expect(linearFit([3, 3, 3], [1, 2, 3])).toBeNull();
  });

  it('chooses round axis ticks', () => {
    const a = niceAxis(0, 10);
    expect(a.ticks).toEqual([0, 2, 4, 6, 8, 10]);
    const b = niceAxis(0, 0.87);
    expect(b.max).toBeCloseTo(1, 10);
    expect(b.ticks.length).toBe(6);
    const c = niceAxis(5, 5);
    expect(c.min).toBeLessThan(5);
    expect(c.max).toBeGreaterThan(5);
  });
});

describe('table', () => {
  const cols: Column[] = [
    { id: 'v', name: 'V', unit: 'V', formula: '', calculated: false },
    { id: 'i', name: 'I', unit: 'A', formula: '', calculated: false },
    { id: 'r', name: 'R', unit: 'Ω', formula: 'A/B', calculated: true },
  ];

  it('calculates R = V / I from typed readings', () => {
    const vals = columnValues(cols, { id: '1', cells: { v: '3', i: '0.5' } });
    expect(vals.map((x) => x.value)).toEqual([3, 0.5, 6]);
  });

  it('leaves empty rows blank', () => {
    const vals = columnValues(cols, { id: '2', cells: {} });
    expect(vals.map((x) => x.value)).toEqual([null, null, null]);
  });

  it('only lets a formula use columns to its left', () => {
    const bad: Column[] = [
      ...cols.slice(0, 2),
      { id: 'r', name: 'R', unit: '', formula: 'C', calculated: true },
    ];
    const vals = columnValues(bad, { id: '3', cells: { v: '1', i: '2' } });
    expect(vals[2].error).toContain('left');
  });

  it('exports CSV', () => {
    const csv = toCsv(cols, [{ id: '1', cells: { v: '3', i: '0.5' } }]);
    expect(csv).toBe('V (V),I (A),R (Ω)\n3,0.5,6');
    expect(formatNumber(0.1 + 0.2)).toBe('0.3');
  });
});