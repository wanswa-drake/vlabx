import { linearFit } from './stats';

export const W_SMALL = 120; // small squares across the paper (12 large squares)
export const H_SMALL = 90;  // small squares up the paper (9 large squares)

export interface Pt { u: number; v: number; } // position on the paper, in small squares
export interface Line { a: Pt; b: Pt; }
export interface Triangle { u1: number; u2: number; }
export interface XAxis { u1: number; u2: number; v: number; } // the horizontal line the student drew
export interface YAxis { v1: number; v2: number; u: number; } // the vertical line the student drew
export interface ScaleMark { axis: 'x' | 'y'; pos: number; text: string; } // a number written on an axis
// x0 and y0 are the values at the left and bottom edges of the paper;
// xStep and yStep are the values of one large square
export interface Scale { x0: number; xStep: number; y0: number; yStep: number; }

const parseNum = (t: string) => {
  const s = t.trim().replace(',', '.');
  return s === '' ? NaN : Number(s);
};

export interface AxisFit {
  a: number;           // value at position 0 (the paper edge)
  k: number;           // value per small square
  count: number;       // how many numbers the student wrote
  consistent: boolean; // do the numbers increase evenly?
}

// Works out the scale from the numbers the student wrote on one axis
export function fitAxis(marks: ScaleMark[], axis: 'x' | 'y'): AxisFit | null {
  const pts = marks
    .filter((m) => m.axis === axis)
    .map((m) => ({ pos: m.pos, val: parseNum(m.text) }))
    .filter((p) => Number.isFinite(p.val));
  const n = pts.length;
  if (n < 2) return null;
  const mp = pts.reduce((s, p) => s + p.pos, 0) / n;
  const mv = pts.reduce((s, p) => s + p.val, 0) / n;
  let spp = 0;
  let spv = 0;
  for (const p of pts) {
    spp += (p.pos - mp) * (p.pos - mp);
    spv += (p.pos - mp) * (p.val - mv);
  }
  if (spp === 0) return null;
  const k = spv / spp;
  if (!(k > 0)) return null; // numbers must increase to the right and upwards
  const a = mv - k * mp;
  const tol = 0.02 * k * 10; // 2% of one large square
  const consistent = pts.every((p) => Math.abs(p.val - (a + k * p.pos)) <= tol);
  return { a, k, count: n, consistent };
}

export function deriveScale(marks: ScaleMark[]): Scale | null {
  const fx = fitAxis(marks, 'x');
  const fy = fitAxis(marks, 'y');
  if (!fx || !fy) return null;
  return { x0: fx.a, xStep: fx.k * 10, y0: fy.a, yStep: fy.k * 10 };
}

export const toPaper = (sc: Scale, x: number, y: number): Pt => ({
  u: ((x - sc.x0) / sc.xStep) * 10,
  v: ((y - sc.y0) / sc.yStep) * 10,
});

export const toValue = (sc: Scale, p: Pt) => ({
  x: sc.x0 + (p.u / 10) * sc.xStep,
  y: sc.y0 + (p.v / 10) * sc.yStep,
});

// Height of the student's line at a given position across the paper
export function lineV(line: Line, u: number): number | null {
  if (line.a.u === line.b.u) return null;
  return line.a.v + ((line.b.v - line.a.v) * (u - line.a.u)) / (line.b.u - line.a.u);
}

const clean = (x: number) => Number(x.toPrecision(8));
const roundTo = (x: number, res: number) => clean(Math.round(x / res) * res);

export interface Reading { x1: number; y1: number; x2: number; y2: number; }

// What the student can read off the paper at the two corners of the gradient triangle,
// to the nearest half small square
export function readTriangle(sc: Scale, line: Line, tri: Triangle): Reading | null {
  const v1 = lineV(line, tri.u1);
  const v2 = lineV(line, tri.u2);
  if (v1 === null || v2 === null) return null;
  const p = toValue(sc, { u: tri.u1, v: v1 });
  const q = toValue(sc, { u: tri.u2, v: v2 });
  const rx = sc.xStep / 20;
  const ry = sc.yStep / 20;
  return {
    x1: roundTo(p.x, rx), y1: roundTo(p.y, ry),
    x2: roundTo(q.x, rx), y2: roundTo(q.y, ry),
  };
}

export interface MarkInput {
  xCol: { name: string; unit: string };
  yCol: { name: string; unit: string };
  xTitle: string;
  yTitle: string;
  graphTitle: string;
  xAxis: XAxis | null;
  yAxis: YAxis | null;
  marks: ScaleMark[];
  data: { x: number; y: number }[]; // the student's complete table rows
  points: Pt[];
  line: Line | null;
  tri: Triangle | null;
  answer: string;
  answerUnit: string;
  intercept: string; // optional; only marked when the student types something
}

export interface MarkItem { label: string; marks: number; max: number; note: string; }
export interface MarkResult { items: MarkItem[]; score: number; max: number; }

const squash = (s: string) => s.toLowerCase().replace(/\s+/g, '');

function unitMatches(answer: string, yUnit: string, xUnit: string): boolean {
  const a = squash(answer);
  const y = squash(yUnit);
  const x = squash(xUnit);
  if (y !== '' && y === x) {
    // The same unit on both axes means the gradient has no unit
    return a === '' || ['none', 'nounit', 'nounits', 'unitless', 'dimensionless', '1', '-'].includes(a);
  }
  if (a === '') return false;
  if (y === '' || x === '') return true;
  if (a === `${y}/${x}` || a === `${y}${x}^-1` || a === `${y}${x}⁻¹`) return true;
  if (y === 'v' && x === 'a') return ['ω', 'ohm', 'ohms'].includes(a); // V/A is the ohm
  return false;
}

// Marks the graph out of 21 (23 with the optional intercept), like an examiner
export function mark(inp: MarkInput): MarkResult {
  const items: MarkItem[] = [];
  const add = (label: string, marks: number, max: number, note: string) => {
    items.push({ label, marks, max, note });
  };
  const { data, xAxis, yAxis } = inp;
  const sc = deriveScale(inp.marks);
  const fx = fitAxis(inp.marks, 'x');
  const fy = fitAxis(inp.marks, 'y');
  const fit = linearFit(data.map((d) => d.x), data.map((d) => d.y));

  // 1 and 2. Axes drawn (2 marks)
  const xLen = xAxis ? xAxis.u2 - xAxis.u1 : 0;
  const yLen = yAxis ? yAxis.v2 - yAxis.v1 : 0;
  add(
    'x axis drawn', xLen >= 60 ? 1 : 0, 1,
    !xAxis ? 'Draw a horizontal line for the x axis.'
      : xLen >= 60 ? 'A long, straight x axis.'
      : 'Make the x axis longer: at least half the width of the paper.'
  );
  add(
    'y axis drawn', yLen >= 45 ? 1 : 0, 1,
    !yAxis ? 'Draw a vertical line for the y axis.'
      : yLen >= 45 ? 'A long, straight y axis.'
      : 'Make the y axis longer: at least half the height of the paper.'
  );

  // 3 and 4. Scale marked on each axis (2 marks)
  const scaleItem = (f: AxisFit | null, axisName: string, label: string) => {
    if (!f) {
      add(label, 0, 1, `Write the scale on the ${axisName} axis: at least three numbers that increase evenly.`);
    } else if (f.count < 3) {
      add(label, 0, 1, `Write at least three numbers along the ${axisName} axis.`);
    } else if (!f.consistent) {
      add(label, 0, 1, `The numbers on the ${axisName} axis do not increase evenly. Check each one.`);
    } else {
      add(label, 1, 1, `The scale on the ${axisName} axis is clearly marked.`);
    }
  };
  scaleItem(fx, 'x', 'Scale marked on the x axis');
  scaleItem(fy, 'y', 'Scale marked on the y axis');

  // 5. Axis titles (2 marks)
  const nameInTitle = (title: string, col: { name: string; unit: string }) => {
    const t = squash(title);
    const nameOk = squash(col.name) !== '' && t.includes(squash(col.name));
    const unitOk = squash(col.unit) === '' || t.includes(squash(col.unit));
    return nameOk && unitOk;
  };
  const example = (c: { name: string; unit: string }) => (c.unit ? `${c.name} (${c.unit})` : c.name);
  const xT = nameInTitle(inp.xTitle, inp.xCol);
  const yT = nameInTitle(inp.yTitle, inp.yCol);
  add(
    'Axes labelled', (xT ? 1 : 0) + (yT ? 1 : 0), 2,
    xT && yT
      ? 'Both axes name the quantity and its unit.'
      : `Each axis needs a title with the quantity and its unit, for example "${example(!xT ? inp.xCol : inp.yCol)}".`
  );

  // 6. Graph title (1 mark)
  const gt = squash(inp.graphTitle);
  const graphTitled =
    gt !== '' &&
    squash(inp.xCol.name) !== '' && squash(inp.yCol.name) !== '' &&
    gt.includes(squash(inp.xCol.name)) && gt.includes(squash(inp.yCol.name));
  add(
    'Graph titled', graphTitled ? 1 : 0, 1,
    graphTitled ? 'The title names both quantities.'
      : `Give the graph a title, for example "Graph of ${inp.yCol.name || 'y'} against ${inp.xCol.name || 'x'}".`
  );

  // 7 and 8. Scale choice (2 marks)
  if (!sc) {
    add('Simple scale', 0, 1, 'Mark the scale on both axes first.');
    add('Scale fills the axes', 0, 1, 'Mark the scale on both axes first.');
  } else {
    const simple = (s: number) => {
      const m = s / Math.pow(10, Math.floor(Math.log10(s)));
      return [1, 2, 5, 10].some((k) => Math.abs(m - k) < 1e-6);
    };
    const simpleOk = simple(sc.xStep) && simple(sc.yStep);
    add(
      'Simple scale', simpleOk ? 1 : 0, 1,
      simpleOk ? 'Easy numbers to read (1, 2 or 5 per large square).'
        : 'Choose a scale that is easy to read, such as 1, 2 or 5 per large square.'
    );

    if (data.length === 0) {
      add('Scale fills the axes', 0, 1, 'Fill in your table first.');
    } else if (!xAxis || !yAxis) {
      add('Scale fills the axes', 0, 1, 'Draw both axes first.');
    } else {
      const us = data.map((d) => toPaper(sc, d.x, d.y).u);
      const vs = data.map((d) => toPaper(sc, d.x, d.y).v);
      const eps = 0.5;
      const inside =
        us.every((u) => u >= xAxis.u1 - eps && u <= xAxis.u2 + eps) &&
        vs.every((v) => v >= yAxis.v1 - eps && v <= yAxis.v2 + eps);
      const fillX = (Math.max(...us) - xAxis.u1) / (xAxis.u2 - xAxis.u1);
      const fillY = (Math.max(...vs) - yAxis.v1) / (yAxis.v2 - yAxis.v1);
      const fills = inside && fillX >= 0.5 && fillY >= 0.5;
      add(
        'Scale fills the axes', fills ? 1 : 0, 1,
        fills ? 'Your points use more than half of each axis.'
          : !inside ? 'Some of your readings do not fit on your axes with this scale.'
          : 'Use more of the paper: the points should spread over at least half of each axis.'
      );
    }
  }

  // 9. Points (4 marks)
  if (!sc || data.length === 0) {
    add(
      'Points plotted accurately', 0, 4,
      data.length === 0 ? 'Fill in your table first.' : 'Mark the scale on both axes first.'
    );
  } else {
    const used = inp.points.map(() => false);
    let correct = 0;
    for (const d of data) {
      const e = toPaper(sc, d.x, d.y);
      let best = -1;
      let bestD = Infinity;
      inp.points.forEach((p, i) => {
        if (used[i]) return;
        const dist = Math.hypot(p.u - e.u, p.v - e.v);
        if (dist < bestD) { bestD = dist; best = i; }
      });
      if (best >= 0 && bestD <= 1.0) {
        used[best] = true;
        correct++;
      }
    }
    add(
      'Points plotted accurately', Math.round((4 * correct) / data.length), 4,
      `${correct} of ${data.length} points are within 1 mm of the right place.` +
        (inp.points.length > data.length ? ' You have extra points.' : '')
    );
  }

  // 10 and 11. Line of best fit (3 marks)
  if (!inp.line) {
    add('Line of best fit drawn', 0, 1, 'Draw a straight line through the points with the line tool.');
    add('Line of best fit accurate', 0, 2, 'Draw your line first.');
  } else {
    add('Line of best fit drawn', 1, 1, 'A line has been drawn.');
    if (!sc || !fit) {
      add('Line of best fit accurate', 0, 2, 'Needs a marked scale and at least two complete readings.');
    } else {
      const a = toValue(sc, inp.line.a);
      const b = toValue(sc, inp.line.b);
      const dx = b.x - a.x;
      if (Math.abs(dx) < 1e-12) {
        add('Line of best fit accurate', 0, 2, 'Your line is vertical, so it has no gradient.');
      } else {
        const slope = (b.y - a.y) / dx;
        const rel = Math.abs(slope - fit.slope) / Math.max(Math.abs(fit.slope), 1e-12);
        const marks = rel <= 0.05 ? 2 : rel <= 0.1 ? 1 : 0;
        add(
          'Line of best fit accurate', marks, 2,
          marks === 2 ? 'Your line follows the trend of the points closely.'
            : marks === 1 ? 'Your line is close, but it could balance the points better.'
            : 'Your line does not follow the trend of the points. Aim for equal scatter above and below.'
        );
      }
    }
  }

  // 12. Gradient triangle (1 mark)
  const reading = sc && inp.line && inp.tri ? readTriangle(sc, inp.line, inp.tri) : null;
  if (!inp.tri || !reading) {
    add('Large gradient triangle', 0, 1, 'Mark two points far apart on your line to make a large triangle.');
  } else {
    const wide = Math.abs(inp.tri.u2 - inp.tri.u1) >= 60;
    add(
      'Large gradient triangle', wide ? 1 : 0, 1,
      wide ? 'A large triangle gives an accurate gradient.'
        : 'Use a larger triangle: the two points should be at least half the width of the paper apart.'
    );
  }

  // 13. Arithmetic (1 mark)
  const ans = parseNum(inp.answer);
  if (!reading) {
    add('Gradient calculated correctly', 0, 1, 'Make your gradient triangle first.');
  } else if (!Number.isFinite(ans)) {
    add('Gradient calculated correctly', 0, 1, 'Type your gradient.');
  } else {
    const dx = reading.x2 - reading.x1;
    const expected = dx === 0 ? NaN : (reading.y2 - reading.y1) / dx;
    const ok = Number.isFinite(expected) && Math.abs(ans - expected) <= 0.02 * Math.abs(expected);
    add(
      'Gradient calculated correctly', ok ? 1 : 0, 1,
      ok ? 'Your calculation matches your triangle.' : 'Check your calculation: gradient = change in y ÷ change in x.'
    );
  }

  // 14. Final answer (2 marks)
  if (!fit || !Number.isFinite(ans)) {
    add('Final answer accurate', 0, 2, 'Needs complete readings and a gradient.');
  } else {
    const rel = Math.abs(ans - fit.slope) / Math.max(Math.abs(fit.slope), 1e-12);
    const marks = rel <= 0.05 ? 2 : rel <= 0.1 ? 1 : 0;
    add(
      'Final answer accurate', marks, 2,
      marks === 2 ? 'Your gradient agrees with the data very well.'
        : marks === 1 ? 'Your gradient is close to the data, within about 10%.'
        : 'Your gradient is far from what the data gives. Check your line and your triangle.'
    );
  }

  // 15. Unit (1 mark)
  const unitOk = unitMatches(inp.answerUnit, inp.yCol.unit, inp.xCol.unit);
  add(
    'Unit of the gradient', unitOk ? 1 : 0, 1,
    unitOk ? 'Correct unit.'
      : `The gradient has the unit of y per unit of x, here ${inp.yCol.unit || '?'}/${inp.xCol.unit || '?'}.`
  );

  // 16. Intercept (optional, 2 marks): only counted when the student gives one
  if (inp.intercept.trim() !== '') {
    const icpt = parseNum(inp.intercept);
    if (!fit || !sc) {
      add('Intercept read correctly', 0, 2, 'Needs complete readings and a marked scale.');
    } else if (!Number.isFinite(icpt)) {
      add('Intercept read correctly', 0, 2, 'Type a number for the intercept.');
    } else {
      const tol = Math.max(0.1 * Math.abs(fit.intercept), sc.yStep / 10);
      const err = Math.abs(icpt - fit.intercept);
      const marks = err <= tol ? 2 : err <= 2 * tol ? 1 : 0;
      add(
        'Intercept read correctly', marks, 2,
        marks === 2 ? 'Your intercept agrees with the data.'
          : marks === 1 ? 'Your intercept is close.'
          : 'Your intercept is far from what the data gives. Read where your line meets the y axis.'
      );
    }
  }

  const score = items.reduce((a, i) => a + i.marks, 0);
  const max = items.reduce((a, i) => a + i.max, 0);
  return { items, score, max };
}
// ---- Choosing a scale: the method ----
const NICE = [1, 2, 5, 10];

// The smallest simple number (1, 2 or 5 times a power of ten) that is not smaller than x
export function niceStepUp(x: number): number {
  const base = Math.pow(10, Math.floor(Math.log10(x)));
  const m = x / base;
  const f = NICE.find((k) => m <= k + 1e-9) ?? 10;
  return Number((f * base).toPrecision(10));
}

export interface AxisPlan {
  step: number;     // value of one large square
  start: number;    // value where the axis starts
  squares: number;  // large squares available on the axis
  rawFrom: number;  // the start value used in the first division
  raw: number;      // (highest − rawFrom) ÷ squares, before rounding up
  fill: number;     // how much of the axis the readings will cover (0 to 1)
}

// The method: divide the range of the readings by the number of large squares,
// then round up to a simple number
export function bestScale(
  lowest: number, highest: number, squares: number, fromZero: boolean
): AxisPlan | null {
  if (!Number.isFinite(lowest) || !Number.isFinite(highest) || squares < 1) return null;
  if (!(highest > lowest)) return null;
  const zero = fromZero && lowest >= 0;
  const startFor = (step: number) =>
    zero ? 0 : Number((Math.floor(lowest / step + 1e-9) * step).toPrecision(10));
  const rawFrom = zero ? 0 : lowest;
  const raw = (highest - rawFrom) / squares;
  let step = niceStepUp(raw);
  let start = startFor(step);
  for (let i = 0; i < 4 && highest > start + step * squares + 1e-9; i++) {
    step = niceStepUp((highest - start) / squares);
    start = startFor(step);
  }
  return { step, start, squares, rawFrom, raw, fill: (highest - start) / (step * squares) };
}

// The numbers to write on an axis: one at every large square
export function scaleMarks(axis: 'x' | 'y', from: number, plan: AxisPlan): ScaleMark[] {
  const out: ScaleMark[] = [];
  for (let k = 0; k <= plan.squares; k++) {
    out.push({
      axis, pos: from + 10 * k,
      text: String(Number((plan.start + k * plan.step).toPrecision(6))),
    });
  }
  return out;
}