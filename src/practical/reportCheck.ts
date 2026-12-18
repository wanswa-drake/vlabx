import type { MarkItem, MarkResult } from '../labbook/paper';
import type { PracticalItem } from './items';
import type { Report } from './report';
import { parseNumber } from './answerCheck';

const has = (text: string, words: string[]) => {
  const t = text.toLowerCase();
  return words.some((w) => t.includes(w));
};

const build = (items: MarkItem[]): MarkResult => ({
  items,
  score: items.reduce((a, i) => a + i.marks, 0),
  max: items.reduce((a, i) => a + i.max, 0),
});

// The first number in a piece of text, for example 1 in "The resistance is 1 Ω"
export function firstNumber(text: string): number {
  const m = /\d+(?:[.,]\d+)?(?:\s*[x×*]\s*10\s*\^?\s*[-⁻+]?\s*[0-9⁰¹²³⁴⁵⁶⁷⁸⁹]+|e[-+]?\d+)?/i.exec(text);
  return m ? parseNumber(m[0]) : NaN;
}

// (a) aim, (b) variables, (c) hypothesis: 5 marks
export function checkPlan(item: PracticalItem, r: Report): MarkResult {
  const items: MarkItem[] = [];
  const aimOk =
    has(r.aim, ['determine', 'investigate', 'find', 'verify', 'measure', 'show', 'prove', 'test', 'establish']) &&
    has(r.aim, item.aimWords);
  items.push({
    label: 'Aim', marks: aimOk ? 1 : 0, max: 1,
    note: aimOk ? 'The aim says what the experiment will find out.'
      : 'Write the aim as one sentence, for example "An experiment to determine …".',
  });

  const field = (label: string, text: string, words: string[], hint: string) => {
    const ok = has(text, words);
    items.push({ label, marks: ok ? 1 : 0, max: 1, note: ok ? 'Good.' : hint });
  };
  field('Independent variable (the one you change)', r.independent, item.expect.independent,
    'Say which quantity you will change on purpose.');
  field('Dependent variable (the one you measure)', r.dependent, item.expect.dependent,
    'Say which quantity you will measure to see the effect.');
  field('Controlled variable (kept constant)', r.controlled, item.expect.controlled,
    'Name one quantity that must stay the same so the test is fair.');

  const hypOk = r.hypothesis.trim() !== '' && (/\d/.test(r.hypothesis) || has(r.hypothesis, item.expect.prediction));
  items.push({
    label: 'Hypothesis', marks: hypOk ? 1 : 0, max: 1,
    note: hypOk ? 'A statement that your experiment can test.'
      : 'Write a statement that your experiment will test, for example "The resistance of the filament is 1 Ω".',
  });
  return build(items);
}

// (d) list of apparatus and (e) procedure: 5 marks
export function checkMethod(item: PracticalItem, r: Report): MarkResult {
  const items: MarkItem[] = [];

  const missing = item.apparatus.filter((a) => !has(r.apparatusList, a.keywords));
  const share = (item.apparatus.length - missing.length) / item.apparatus.length;
  items.push({
    label: 'List of apparatus and materials',
    marks: missing.length === 0 ? 2 : share >= 0.6 ? 1 : 0, max: 2,
    note: missing.length === 0
      ? 'Every item from the apparatus list is there.'
      : `Missing from your list: ${missing.map((m) => m.name).join('; ')}.`,
  });

  const groups = item.procedure;
  const hit = groups.filter((g) => has(r.procedure, g.words));
  const left = groups.filter((g) => !hit.includes(g)).map((g) => g.label);
  const marks =
    hit.length >= Math.ceil(groups.length * 0.75) ? 3
      : hit.length >= Math.ceil(groups.length * 0.5) ? 2
      : hit.length >= 1 ? 1 : 0;
  items.push({
    label: 'Procedure and set-up', marks, max: 3,
    note: left.length === 0
      ? 'Your procedure covers every stage.'
      : `${marks === 3 ? 'Good. You could also mention' : 'Your procedure should also say'}: ${left.join('; ')}.`,
  });
  return build(items);
}

// Calculation, (g) sources of error, (h) precautions, (i) conclusion: 8 marks
export function checkWriteUp(item: PracticalItem, r: Report): MarkResult {
  const items: MarkItem[] = [];

  const calcOk = r.working.includes('=') && (r.working.match(/\d/g) ?? []).length >= 3;
  items.push({
    label: 'Calculation of the slope shown', marks: calcOk ? 1 : 0, max: 1,
    note: calcOk ? 'Your working is shown.'
      : 'Show your working, for example S = (y₂ − y₁) ÷ (x₂ − x₁) = …',
  });

  const errHits = item.guide.errors.filter((e) => has(r.errors, e.words)).length;
  items.push({
    label: 'Sources of error', marks: Math.min(errHits, 2), max: 2,
    note: errHits >= 2 ? 'Two good sources of error.'
      : errHits === 1 ? 'One good source of error. Give a second one.'
      : 'Give two sources of error that could affect your readings.',
  });

  const preHits = item.guide.precautions.filter((e) => has(r.precautions, e.words)).length;
  items.push({
    label: 'Precautions', marks: Math.min(preHits, 2), max: 2,
    note: preHits >= 2 ? 'Two good precautions.'
      : preHits === 1 ? 'One good precaution. Give a second one.'
      : 'Give two precautions that you took to get reliable readings.',
  });

  items.push({
    label: 'Conclusion: says whether the hypothesis is qualified', marks: r.verdict !== '' ? 1 : 0, max: 1,
    note: r.verdict !== '' ? `You said the hypothesis is ${r.verdict}.`
      : 'Say whether your hypothesis is qualified or disqualified.',
  });

  const refers =
    has(r.conclusion, ['graph', 'slope', 'gradient', 'value', 'intercept', 'result', 'obtained']) ||
    (r.value.trim() !== '' && r.conclusion.includes(r.value.trim()));
  items.push({
    label: 'Conclusion: uses the graph or the value', marks: refers ? 1 : 0, max: 1,
    note: refers ? 'Your conclusion refers to your results.'
      : 'Support your conclusion with the value of the slope, the intercept or your graph.',
  });

  // Does the verdict agree with the student's own hypothesis and answer?
  const hyp = firstNumber(r.hypothesis);
  const val = parseNumber(r.value);
  if (Number.isFinite(hyp) && Number.isFinite(val)) {
    const close = Math.abs(hyp - val) / Math.max(Math.abs(val), 1e-300) <= 0.1;
    const expected = close ? 'qualified' : 'disqualified';
    const ok = r.verdict === expected;
    items.push({
      label: 'Conclusion agrees with your results', marks: ok ? 1 : 0, max: 1,
      note: ok ? 'Your verdict matches your hypothesis and your answer.'
        : `Your hypothesis is ${fmt(hyp)} and your answer is ${fmt(val)}, so the hypothesis is ${expected}.`,
    });
  } else {
    const ok = r.conclusion.toLowerCase().includes('hypothes');
    items.push({
      label: 'Conclusion agrees with your results', marks: ok ? 1 : 0, max: 1,
      note: ok ? 'Your conclusion mentions the hypothesis.' : 'Your conclusion should say what happened to your hypothesis.',
    });
  }
  return build(items);
}

const fmt = (v: number) => String(Number(v.toPrecision(3)));