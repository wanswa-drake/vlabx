import { describe, it, expect } from 'vitest';
import { checkTable, decimals } from './tableCheck';
import { TASKS } from './tasks';
import type { Column, Row } from './labbookStore';

const cols: Column[] = [
  { id: 'v', name: 'V', unit: 'V', formula: '', calculated: false },
  { id: 'i', name: 'I', unit: 'A', formula: '', calculated: false },
  { id: 'r', name: 'R', unit: 'Ω', formula: '', calculated: false },
];

const good = [
  ['1.42', '0.142', '10.0'],
  ['2.83', '0.283', '10.0'],
  ['4.25', '0.425', '10.0'],
  ['5.66', '0.567', '10.0'],
  ['7.08', '0.708', '10.0'],
];

const rowsFrom = (d: string[][]): Row[] =>
  d.map((vals, i) => ({ id: `r${i}`, cells: { v: vals[0], i: vals[1], r: vals[2] } }));

const ohm = TASKS.find((t) => t.id === 'ohm')!;
const free = TASKS.find((t) => t.id === 'free')!;
const item = (r: ReturnType<typeof checkTable>, label: string) => r.items.find((i) => i.label === label)!;

describe('counting decimal places', () => {
  it('counts the digits after the point', () => {
    expect(decimals('2.50')).toBe(2);
    expect(decimals('3')).toBe(0);
    expect(decimals('0,5')).toBe(1);
  });
});

describe('checking a table the student designed', () => {
  it('gives full marks to a good Ohm’s law table', () => {
    const r = checkTable(cols, rowsFrom(good), ohm);
    expect(r.max).toBe(13);
    expect(r.score).toBe(13);
  });

  it('gives nothing for an empty table', () => {
    const r = checkTable([], [], ohm);
    expect(r.score).toBe(0);
    expect(r.items.length).toBe(1);
  });

  it('asks for units', () => {
    const noUnit = cols.map((c) => (c.id === 'r' ? { ...c, unit: '' } : c));
    expect(item(checkTable(noUnit, rowsFrom(good), ohm), 'Every heading has a unit').marks).toBe(0);
  });

  it('asks for more readings', () => {
    const r = checkTable(cols, rowsFrom(good.slice(0, 3)), ohm);
    expect(item(r, 'Enough readings').marks).toBe(1);
    expect(item(checkTable(cols, rowsFrom(good.slice(0, 1)), ohm), 'Enough readings').marks).toBe(0);
  });

  it('wants the same decimal places in a column', () => {
    const uneven = good.map((row) => [...row]);
    uneven[1][0] = '2.8';
    const r = checkTable(cols, rowsFrom(uneven), ohm);
    expect(item(r, 'Same decimal places in each column').marks).toBe(1);
  });

  it('catches more precision than the instrument can give', () => {
    const fussy = good.map((row) => [...row]);
    fussy[0][0] = '1.4213';
    const r = checkTable(cols, rowsFrom(fussy), ohm);
    expect(item(r, 'Sensible precision').marks).toBe(0);
  });

  it('wants readings in order', () => {
    const shuffled = [good[3], good[1], good[2], good[0], good[4]];
    const r = checkTable(cols, rowsFrom(shuffled), ohm);
    expect(item(r, 'Readings in order').marks).toBe(0);
    expect(item(r, 'Good range of readings').marks).toBe(1);
  });

  it('catches a wrong calculation and says which row', () => {
    const slip = good.map((row) => [...row]);
    slip[1][2] = '12.0';
    const r = checkTable(cols, rowsFrom(slip), ohm);
    const calc = item(r, 'Calculated resistance correct');
    expect(calc.marks).toBe(1);
    expect(calc.note).toContain('row 2');
  });

  it('notices a missing quantity', () => {
    const noCurrent = cols.filter((c) => c.id !== 'i');
    const r = checkTable(noCurrent, rowsFrom(good), ohm);
    expect(item(r, 'Measured quantities recorded').marks).toBe(1);
  });

  it('still gives general feedback when the investigation is the student’s own', () => {
    const r = checkTable(cols, rowsFrom(good), free);
    expect(r.max).toBe(6);
    expect(r.score).toBe(6);
  });
});