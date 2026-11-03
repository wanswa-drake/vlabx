import type { Column, Row } from './labbookStore';
import type { MarkItem, MarkResult } from './paper';
import type { Task, QuantityRule } from './tasks';

const norm = (s: string) => s.toLowerCase().replace(/[\s.()]/g, '');

const parse = (t: string) => {
  const s = t.trim().replace(',', '.');
  return s === '' ? NaN : Number(s);
};

// How many digits the student wrote after the decimal point
export function decimals(text: string): number {
  const t = text.trim().replace(',', '.');
  const i = t.indexOf('.');
  return i < 0 ? 0 : t.length - i - 1;
}

const nameMatches = (heading: string, names: string[]) => {
  const n = norm(heading);
  return n !== '' && names.some((nm) => n === nm || (nm.length >= 4 && n.includes(nm)));
};

const cellText = (r: Row, c: Column) => (r.cells[c.id] ?? '').trim();

// Marks the student's own results table, like an examiner
export function checkTable(columns: Column[], rows: Row[], task: Task): MarkResult {
  const items: MarkItem[] = [];
  const add = (label: string, marks: number, max: number, note: string) => {
    items.push({ label, marks, max, note });
  };
  const finish = (): MarkResult => ({
    items,
    score: items.reduce((a, i) => a + i.marks, 0),
    max: items.reduce((a, i) => a + i.max, 0),
  });

  if (columns.length === 0) {
    add('Results table started', 0, 1, 'Add a column for each quantity you measure.');
    return finish();
  }

  // 1. Headings
  const named = columns.every((c) => c.name.trim() !== '');
  add(
    'Every column has a heading', named ? 1 : 0, 1,
    named ? 'Every column says what it shows.' : 'Give every column a heading that says what it shows.'
  );

  // 2. Units
  const united = columns.every((c) => c.unit.trim() !== '');
  add(
    'Every heading has a unit', united ? 1 : 0, 1,
    united ? 'Every heading has a unit.' : 'Write a unit in every heading, or "none" if the quantity has no unit.'
  );

  // 3. Did the student record the quantities the task needs?
  const matched: { rule: QuantityRule; col: Column; unitOk: boolean }[] = [];
  for (const rule of task.quantities) {
    const col = columns.find((c) => nameMatches(c.name, rule.names));
    if (col) matched.push({ rule, col, unitOk: rule.units.includes(norm(col.unit)) });
  }
  if (task.quantities.length > 0) {
    const good = matched.filter((m) => m.unitOk).length;
    const missing = task.quantities.filter((q) => !matched.some((m) => m.rule === q)).map((q) => q.label);
    const badUnit = matched.filter((m) => !m.unitOk).map((m) => m.rule.label);
    const parts: string[] = [];
    if (missing.length > 0) parts.push(`No column found for: ${missing.join(', ')}.`);
    if (badUnit.length > 0) parts.push(`Check the unit for: ${badUnit.join(', ')}.`);
    add(
      'Measured quantities recorded', good, task.quantities.length,
      parts.length === 0 ? 'You recorded every quantity the task needs, with sensible units.' : parts.join(' ')
    );
  }

  // The columns holding the student's own measurements
  const measuredCols = matched.length > 0 ? matched.map((m) => m.col) : columns;
  const complete = rows.filter((r) => measuredCols.every((c) => Number.isFinite(parse(cellText(r, c)))));

  // 4. Enough readings
  const n = complete.length;
  const need = task.minReadings;
  add(
    'Enough readings', n >= need ? 2 : n >= need - 2 && n > 0 ? 1 : 0, 2,
    n >= need
      ? `${n} complete readings. Good.`
      : `You have ${n} complete reading${n === 1 ? '' : 's'}. Take at least ${need}.`
  );

  // 5 and 6. A good range, taken in order
  if (task.independent) {
    const m = matched.find((x) => x.rule.key === task.independent);
    const label = task.quantities.find((q) => q.key === task.independent)?.label ?? 'the quantity you change';
    const vals = m ? complete.map((r) => parse(cellText(r, m.col))) : [];
    if (!m || vals.length < 2) {
      add('Good range of readings', 0, 1, `Record several values of the ${label}.`);
      add('Readings in order', 0, 1, `Record several values of the ${label}.`);
    } else {
      const mn = Math.min(...vals.map(Math.abs));
      const mx = Math.max(...vals.map(Math.abs));
      const ratio = mn === 0 ? Infinity : mx / mn;
      const rangeOk = ratio >= task.minRatio;
      add(
        'Good range of readings', rangeOk ? 1 : 0, 1,
        rangeOk ? `The ${label} covers a good range.`
          : `Change the ${label} over a wider range: the largest value should be at least ${task.minRatio} times the smallest.`
      );
      const up = vals.every((v, i) => i === 0 || v >= vals[i - 1]);
      const down = vals.every((v, i) => i === 0 || v <= vals[i - 1]);
      const orderOk = vals.length >= 3 && (up || down);
      add(
        'Readings in order', orderOk ? 1 : 0, 1,
        orderOk ? 'Your readings go steadily in one direction.'
          : `Arrange your readings so the ${label} goes steadily up (or steadily down).`
      );
    }
  }

  // 7. Same number of decimal places within each measured column
  const checkable = measuredCols.filter(
    (c) => rows.map((r) => cellText(r, c)).filter((t) => t !== '').length >= 2
  );
  if (checkable.length === 0) {
    add('Same decimal places in each column', 0, 2, 'Fill in your readings first.');
  } else {
    const uneven = checkable.filter(
      (c) => new Set(rows.map((r) => cellText(r, c)).filter((t) => t !== '').map(decimals)).size > 1
    );
    add(
      'Same decimal places in each column',
      uneven.length === 0 ? 2 : uneven.length === 1 ? 1 : 0, 2,
      uneven.length === 0
        ? 'Every column uses the same number of decimal places throughout.'
        : `Use the same number of decimal places for every reading in: ${uneven.map((c) => c.name || 'a column').join(', ')}.`
    );
  }

  // 8. Precision the instrument can really give
  if (matched.length > 0) {
    const problems: string[] = [];
    for (const m of matched) {
      const limit = m.rule.maxDecimals[norm(m.col.unit)];
      if (limit === undefined) continue;
      const tooMany = rows.some((r) => {
        const t = cellText(r, m.col);
        return t !== '' && decimals(t) > limit;
      });
      if (tooMany) {
        problems.push(`${m.col.name || m.rule.label} (at most ${limit} decimal place${limit === 1 ? '' : 's'})`);
      }
    }
    add(
      'Sensible precision', problems.length === 0 ? 1 : 0, 1,
      problems.length === 0
        ? 'Your readings do not claim more precision than the instrument can give.'
        : `Too many decimal places for the instrument: ${problems.join('; ')}.`
    );
  }

  // 9. Columns the student worked out: are the calculations right?
  for (const rule of task.derived) {
    const col = columns.find((c) => nameMatches(c.name, rule.names));
    if (!col) continue;
    const needCols: Column[] = [];
    for (const k of rule.needs) {
      const m = matched.find((x) => x.rule.key === k);
      if (m) needCols.push(m.col);
    }
    if (needCols.length !== rule.needs.length) continue;

    let total = 0;
    const wrong: number[] = [];
    rows.forEach((r, i) => {
      const typed = parse(cellText(r, col));
      const inputs: Record<string, number> = {};
      let usable = Number.isFinite(typed);
      rule.needs.forEach((k, j) => {
        const v = parse(cellText(r, needCols[j]));
        if (!Number.isFinite(v)) usable = false;
        inputs[k] = v;
      });
      if (!usable) return;
      total++;
      const expected = rule.compute(inputs);
      const err = Math.abs(typed - expected);
      const roundingLimit = 0.5 * Math.pow(10, -decimals(cellText(r, col))) * 1.0001;
      if (!(err <= 0.03 * Math.abs(expected) || err <= roundingLimit)) wrong.push(i + 1);
    });
    if (total === 0) continue;
    const share = (total - wrong.length) / total;
    add(
      `Calculated ${rule.label} correct`,
      wrong.length === 0 ? 2 : share >= 0.7 ? 1 : 0, 2,
      wrong.length === 0
        ? 'Your calculated values are correct.'
        : `Check your calculation in row${wrong.length > 1 ? 's' : ''} ${wrong.join(', ')}.`
    );
  }

  return finish();
}