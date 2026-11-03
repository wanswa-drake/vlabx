import { evaluateFormula, FormulaError } from './formula';
import type { Column, Row } from './labbookStore';

export const LETTERS = 'ABCDEFGH';
export const MAX_COLUMNS = LETTERS.length;

export interface CellValue {
  value: number | null; // null when empty or not a number
  error?: string;
}

// The number in every column of one row (typed or calculated)
export function columnValues(columns: Column[], row: Row): CellValue[] {
  const out: CellValue[] = [];
  columns.forEach((col, ci) => {
    if (!col.calculated) {
      const text = (row.cells[col.id] ?? '').trim();
      const n = text === '' ? NaN : Number(text);
      out.push({ value: Number.isFinite(n) ? n : null });
      return;
    }
    try {
      const v = evaluateFormula(col.formula, (letter) => {
        const li = LETTERS.indexOf(letter);
        if (li < 0 || li >= ci) {
          throw new FormulaError(`Column ${letter} must be to the left of this column`);
        }
        const cv = out[li].value;
        return cv === null ? NaN : cv;
      });
      out.push({ value: Number.isFinite(v) ? v : null });
    } catch (e) {
      out.push({ value: null, error: e instanceof FormulaError ? e.message : 'Invalid formula' });
    }
  });
  return out;
}

export function formatNumber(v: number): string {
  return String(Number(v.toPrecision(4)));
}

function csvCell(text: string): string {
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function toCsv(columns: Column[], rows: Row[]): string {
  const header = columns
    .map((c) => csvCell(c.unit ? `${c.name} (${c.unit})` : c.name))
    .join(',');
  const lines = rows.map((row) => {
    const values = columnValues(columns, row);
    return columns
      .map((c, i) => {
        if (!c.calculated) return csvCell((row.cells[c.id] ?? '').trim());
        const v = values[i].value;
        return v === null ? '' : formatNumber(v);
      })
      .join(',');
  });
  return [header, ...lines].join('\n');
}