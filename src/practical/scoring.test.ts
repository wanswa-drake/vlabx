import { describe, it, expect } from 'vitest';
import { summarise } from './scoring';
import { ITEMS } from './items';
import { emptyReport, type Report } from './report';
import { TASKS } from '../labbook/tasks';
import type { Column, Row } from '../labbook/labbookStore';
import type { PaperData } from '../labbook/paperStore';

const item = ITEMS.find((i) => i.id === 'wire-resistivity')!;
const task = TASKS.find((t) => t.id === 'resistivity')!;

// l (m), V (V), I (A), R (Ω) for a wire of resistivity 4.9e-7 Ω m
const columns: Column[] = [
  { id: 'l', name: 'l', unit: 'm', heading: 'l (m)', formula: '', calculated: false },
  { id: 'v', name: 'V', unit: 'V', heading: 'V (V)', formula: '', calculated: false },
  { id: 'i', name: 'I', unit: 'A', heading: 'I (A)', formula: '', calculated: false },
  { id: 'r', name: 'R', unit: 'Ω', heading: 'R (Ω)', formula: '', calculated: false },
];
const data = [
  ['0.200', '0.216', '0.450', '0.480'],
  ['0.400', '0.365', '0.380', '0.961'],
  ['0.600', '0.476', '0.330', '1.44'],
  ['0.800', '0.557', '0.290', '1.92'],
  ['1.000', '0.625', '0.260', '2.40'],
];
const rows: Row[] = data.map((d, k) => ({ id: `r${k}`, cells: { l: d[0], v: d[1], i: d[2], r: d[3] } }));

// x axis: 0.1 m per large square; y axis: 0.5 Ω per large square
const paper: PaperData = {
  xColId: 'l', yColId: 'r',
  graphTitle: 'Graph of R against l', xTitle: 'Length l (m)', yTitle: 'Resistance R (Ω)',
  xAxis: { u1: 0, u2: 120, v: 0 }, yAxis: { v1: 0, v2: 90, u: 0 },
  xLow: '0.2', xHigh: '1.0', yLow: '0.48', yHigh: '2.4', fromZero: true,
  marks: [
    { axis: 'x', pos: 0, text: '0' }, { axis: 'x', pos: 20, text: '0.2' },
    { axis: 'x', pos: 40, text: '0.4' }, { axis: 'x', pos: 60, text: '0.6' },
    { axis: 'x', pos: 80, text: '0.8' }, { axis: 'x', pos: 100, text: '1.0' },
    { axis: 'y', pos: 0, text: '0' }, { axis: 'y', pos: 10, text: '0.5' },
    { axis: 'y', pos: 20, text: '1.0' }, { axis: 'y', pos: 30, text: '1.5' },
    { axis: 'y', pos: 40, text: '2.0' }, { axis: 'y', pos: 50, text: '2.5' },
  ],
  points: [{ u: 20, v: 10 }, { u: 40, v: 19 }, { u: 60, v: 29 }, { u: 80, v: 38 }, { u: 100, v: 48 }],
  line: { a: { u: 0, v: 0 }, b: { u: 100, v: 48 } },
  tri: { u1: 20, u2: 100 },
  answer: '2.4', answerUnit: 'Ω/m', intercept: '',
  tool: 'plot', checked: false,
};

const report: Report = {
  aim: 'An experiment to determine the resistivity of the specimen wire.',
  independent: 'The length l of the wire between A and the sliding contact',
  dependent: 'Voltage V and current I, so the resistance V/I',
  controlled: 'The diameter of the wire',
  hypothesis: 'The resistivity of the wire is 4.9 × 10⁻⁷ Ω m',
  apparatusList: '1 dry cell, 1 ammeter, 1 voltmeter, constantan wire on a metre rule, a 2 Ω resistor, 1 switch, connecting wires',
  procedure:
    '(a) Connect the circuit as shown. (b) Close the switch with the sliding contact at l = 0.200 m, then read and ' +
    'record the voltmeter and the ammeter. (c) Open the switch. (d) Repeat for l = 0.400, 0.600, 0.800 and 1.000 m, ' +
    'moving the sliding contact. (e) Record the results in a table including V/I. (f) Plot a graph of V/I against l ' +
    'and find the slope. (g) Work out the resistivity from the slope.',
  working: 'S = (2.40 − 0.475) / (1.0 − 0.2) = 2.4 Ω/m, so ρ = S × 2.04 × 10⁻⁷ = 4.9 × 10⁻⁷ Ω m',
  value: '4.9e-7',
  unit: 'Ω m',
  errors: 'Poor contact at the sliding contact. Parallax error when reading the length on the metre rule.',
  precautions: 'Open the switch after each reading so the wire does not heat up. Keep the wire straight.',
  verdict: 'qualified',
  conclusion: 'The slope of the graph gave a resistivity of 4.9 × 10⁻⁷ Ω m, so the hypothesis is qualified.',
};

const good = { item, report, secrets: { wire: 4.9e-7 }, columns, rows, task, paper };

describe('marking a whole practical report', () => {
  it('gives full marks for a perfect practical', () => {
    const s = summarise(good);
    expect(s.sections.map((x) => x.label)).toEqual([
      'Aim, variables and hypothesis', 'Apparatus and procedure', 'Table of results',
      'Graph and slope', 'Final answer', 'Errors, precautions and conclusion',
    ]);
    expect(s.score).toBe(s.max);
    expect(s.max).toBe(5 + 5 + 14 + 21 + 3 + 8);
  });

  it('gives no marks, and does not crash, for an empty practical', () => {
    const s = summarise({
      ...good,
      report: { ...emptyReport }, columns: [], rows: [],
      paper: { ...paper, points: [], line: null, tri: null, marks: [], xAxis: null, yAxis: null },
    });
    expect(s.score).toBe(0);
  });

  it('loses marks only in the part that is wrong', () => {
    const s = summarise({ ...good, report: { ...report, value: '9e-7' } });
    const answer = s.sections.find((x) => x.label === 'Final answer')!;
    expect(answer.score).toBe(1);
    // the hypothesis (4.9e-7) now disagrees with the answer, so the verdict "qualified" also loses a mark
    expect(s.score).toBe(s.max - 3);
  });
});