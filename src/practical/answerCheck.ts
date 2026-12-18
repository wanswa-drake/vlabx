import type { MarkItem, MarkResult } from '../labbook/paper';
import type { AnswerSpec } from './items';

const squash = (s: string) => s.toLowerCase().replace(/\s+/g, '');

const SUPERSCRIPTS: Record<string, string> = {
  '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4',
  '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁻': '-',
};

// Reads numbers such as 0.25, 4.9e-7, 4.9x10^-7 or 4.9 × 10⁻⁷
export function parseNumber(text: string): number {
  const t = text
    .trim()
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]/g, (c) => SUPERSCRIPTS[c])
    .replace(/,/g, '.')
    .replace(/\s+/g, '');
  if (t === '') return NaN;
  const m = /^([+-]?\d*\.?\d+)[x×*]10\^?([+-]?\d+)$/i.exec(t);
  return m ? Number(`${m[1]}e${m[2]}`) : Number(t);
}

// Marks the final answer against the hidden true value (3 marks)
export function checkAnswer(
  spec: AnswerSpec, secrets: Record<string, number>, value: string, unit: string
): MarkResult {
  const truth = spec.truth(secrets);
  const v = parseNumber(value);
  const u = squash(unit);
  const matched = spec.units.find((x) => x.names.includes(u));
  const used = matched ?? spec.units[0];
  const expected = truth * used.factor;
  const examiner = `The examiner's value is ${Number(expected.toPrecision(3))} ${used.show}.`;
  const tol = spec.tolerance ?? { full: 0.05, part: 0.1 };

  const items: MarkItem[] = [];
  if (!Number.isFinite(v)) {
    items.push({ label: 'Final answer accurate', marks: 0, max: 2, note: `You did not give an answer. ${examiner}` });
  } else {
    const rel = Math.abs(v - expected) / Math.max(Math.abs(expected), 1e-300);
    const marks = rel <= tol.full ? 2 : rel <= tol.part ? 1 : 0;
    items.push({
      label: 'Final answer accurate', marks, max: 2,
      note:
        marks === 2 ? `Excellent. ${examiner}`
          : marks === 1 ? `Close, within about ${Math.round(tol.part * 100)}%. ${examiner}`
          : `Not close enough. ${examiner}`,
    });
  }
  items.push({
    label: 'Unit of the answer', marks: matched ? 1 : 0, max: 1,
    note: matched ? 'Correct unit.' : `Check the unit of ${spec.label}. It should be ${spec.units[0].show}.`,
  });
  return {
    items,
    score: items.reduce((a, i) => a + i.marks, 0),
    max: items.reduce((a, i) => a + i.max, 0),
  };
}