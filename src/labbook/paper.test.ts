import { describe, it, expect } from 'vitest';
import { deriveScale, fitAxis, mark, readTriangle, type MarkInput } from './paper';

const xs = [0.142, 0.283, 0.425, 0.567, 0.708];
const ys = [1.42, 2.83, 4.25, 5.66, 7.08];

// A perfect piece of work for an Ohm's law practical:
// x axis labelled every 2 large squares (0.2 A each), y axis every 2 large squares (2 V each)
const good: MarkInput = {
  xCol: { name: 'I', unit: 'A' },
  yCol: { name: 'V', unit: 'V' },
  xTitle: 'Current I (A)',
  yTitle: 'Voltage V (V)',
  graphTitle: 'Graph of V against I',
  xAxis: { u1: 0, u2: 120, v: 0 },
  yAxis: { v1: 0, v2: 90, u: 0 },
  marks: [
    { axis: 'x', pos: 0, text: '0' },
    { axis: 'x', pos: 20, text: '0.2' },
    { axis: 'x', pos: 40, text: '0.4' },
    { axis: 'x', pos: 60, text: '0.6' },
    { axis: 'x', pos: 80, text: '0.8' },
    { axis: 'y', pos: 0, text: '0' },
    { axis: 'y', pos: 20, text: '2' },
    { axis: 'y', pos: 40, text: '4' },
    { axis: 'y', pos: 60, text: '6' },
    { axis: 'y', pos: 80, text: '8' },
  ],
  data: xs.map((x, i) => ({ x, y: ys[i] })),
  points: [{ u: 14, v: 14 }, { u: 28, v: 28 }, { u: 43, v: 43 }, { u: 57, v: 57 }, { u: 71, v: 71 }],
  line: { a: { u: 0, v: 0 }, b: { u: 70, v: 70 } },
  tri: { u1: 10, u2: 70 },
  answer: '10',
  answerUnit: 'Ω',
  intercept: '',
};

const item = (r: ReturnType<typeof mark>, label: string) => r.items.find((i) => i.label === label)!;

describe('the scale comes from the numbers the student writes', () => {
  it('works out the scale from marks on both axes', () => {
    const sc = deriveScale(good.marks)!;
    expect(sc.x0).toBeCloseTo(0, 10);
    expect(sc.xStep).toBeCloseTo(0.1, 10);
    expect(sc.y0).toBeCloseTo(0, 10);
    expect(sc.yStep).toBeCloseTo(1, 10);
  });

  it('needs marks on both axes', () => {
    expect(deriveScale(good.marks.filter((m) => m.axis === 'x'))).toBeNull();
  });

  it('rejects numbers that go down', () => {
    const decreasing = [
      { axis: 'x' as const, pos: 0, text: '2' },
      { axis: 'x' as const, pos: 20, text: '1' },
      { axis: 'x' as const, pos: 40, text: '0' },
    ];
    expect(fitAxis(decreasing, 'x')).toBeNull();
  });
});

describe('marking a hand-drawn graph', () => {
  it('gives full marks for perfect work', () => {
    const r = mark(good);
    expect(r.max).toBe(21);
    expect(r.score).toBe(21);
  });

  it('gives no marks for an empty graph', () => {
    const r = mark({
      ...good, xTitle: '', yTitle: '', graphTitle: '', xAxis: null, yAxis: null, marks: [],
      points: [], line: null, tri: null, answer: '', answerUnit: '',
    });
    expect(r.score).toBe(0);
  });

  it('marks a wrong gradient down', () => {
    expect(mark({ ...good, answer: '12' }).score).toBe(18);
  });

  it('marks badly plotted points down', () => {
    const r = mark({ ...good, points: good.points.map((p) => ({ u: p.u + 5, v: p.v })) });
    expect(item(r, 'Points plotted accurately').marks).toBe(0);
  });

  it('asks for a larger triangle', () => {
    const r = mark({ ...good, tri: { u1: 10, u2: 30 } });
    expect(item(r, 'Large gradient triangle').marks).toBe(0);
    expect(r.score).toBe(20);
  });

  it('wants the axes drawn long enough', () => {
    const r = mark({ ...good, xAxis: { u1: 0, u2: 30, v: 0 }, yAxis: null });
    expect(item(r, 'x axis drawn').marks).toBe(0);
    expect(item(r, 'y axis drawn').marks).toBe(0);
  });

  it('wants at least three numbers on each axis', () => {
    const r = mark({ ...good, marks: good.marks.filter((m) => !(m.axis === 'x' && m.pos > 20)) });
    expect(item(r, 'Scale marked on the x axis').marks).toBe(0);
    expect(item(r, 'Scale marked on the y axis').marks).toBe(1);
  });

  it('spots numbers that do not increase evenly', () => {
    const marks = [
      { axis: 'x' as const, pos: 0, text: '0' },
      { axis: 'x' as const, pos: 20, text: '0.2' },
      { axis: 'x' as const, pos: 40, text: '0.5' },
      ...good.marks.filter((m) => m.axis === 'y'),
    ];
    const r = mark({ ...good, marks });
    expect(item(r, 'Scale marked on the x axis').marks).toBe(0);
  });

  it('rejects an awkward scale such as 0.3 per large square', () => {
    const marks = [
      { axis: 'x' as const, pos: 0, text: '0' },
      { axis: 'x' as const, pos: 10, text: '0.3' },
      { axis: 'x' as const, pos: 20, text: '0.6' },
      ...good.marks.filter((m) => m.axis === 'y'),
    ];
    const r = mark({ ...good, marks });
    expect(item(r, 'Scale marked on the x axis').marks).toBe(1);
    expect(item(r, 'Simple scale').marks).toBe(0);
  });

  it('asks for a graph title naming both quantities', () => {
    expect(item(mark({ ...good, graphTitle: '' }), 'Graph titled').marks).toBe(0);
    expect(item(mark(good), 'Graph titled').marks).toBe(1);
  });

  it('accepts V/A as well as the ohm', () => {
    const r = mark({ ...good, answerUnit: 'V/A' });
    expect(item(r, 'Unit of the gradient').marks).toBe(1);
  });

  it('accepts no unit when both axes use the same unit', () => {
    const r = mark({
      ...good,
      xCol: { name: '1/u', unit: 'cm⁻¹' },
      yCol: { name: '1/v', unit: 'cm⁻¹' },
      answerUnit: '',
    });
    expect(item(r, 'Unit of the gradient').marks).toBe(1);
  });
});

describe('the optional intercept', () => {
  it('is not counted when left blank', () => {
    expect(mark(good).items.some((i) => i.label === 'Intercept read correctly')).toBe(false);
  });

  it('earns marks when it agrees with the data', () => {
    const r = mark({ ...good, intercept: '0' });
    expect(r.max).toBe(23);
    expect(r.score).toBe(23);
  });

  it('earns nothing when far off', () => {
    const r = mark({ ...good, intercept: '3' });
    expect(item(r, 'Intercept read correctly').marks).toBe(0);
    expect(r.score).toBe(21);
  });
});

describe('graph paper helpers', () => {
  it('reads the triangle corners off the line', () => {
    const rd = readTriangle(deriveScale(good.marks)!, good.line!, good.tri!);
    expect(rd?.x1).toBeCloseTo(0.1, 10);
    expect(rd?.y1).toBeCloseTo(1, 10);
    expect(rd?.x2).toBeCloseTo(0.7, 10);
    expect(rd?.y2).toBeCloseTo(7, 10);
  });
});