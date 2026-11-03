import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { MAX_COLUMNS } from './table';
import type { Template } from './templates';

export interface Column {
  id: string;
  name: string;
  unit: string;
  formula: string;      // only used by calculated columns (guided mode)
  calculated: boolean;
  note?: string;        // a short reminder, used by ready-made tables
}

export interface Row {
  id: string;
  cells: Record<string, string>; // what the student typed, by column id
}

interface BookState {
  columns: Column[];
  rows: Row[];
  templateId: string;
  taskId: string;
  addRow: () => void;
  removeRow: (id: string) => void;
  setCell: (rowId: string, colId: string, text: string) => void;
  addColumn: (calculated: boolean) => void;
  removeColumn: (id: string) => void;
  updateColumn: (id: string, patch: Partial<Pick<Column, 'name' | 'unit' | 'formula'>>) => void;
  applyTemplate: (t: Template) => void; // guided mode only
  setTask: (id: string) => void;
  clearReadings: () => void;            // keeps the headings
  newTable: () => void;                 // starts again with nothing
}

const uid = () => crypto.randomUUID();

function fromTemplate(t: Template) {
  const columns: Column[] = t.columns.map((c) => ({
    id: uid(),
    name: c.name,
    unit: c.unit,
    note: c.note,
    formula: c.formula ?? '',
    calculated: !!c.formula,
  }));
  const rows: Row[] = Array.from({ length: 5 }, () => ({ id: uid(), cells: {} }));
  return { columns, rows, templateId: t.id };
}

export const useBook = create<BookState>()(
  persist(
    (set) => ({
      // The student designs the table, so it starts completely blank
      columns: [],
      rows: [],
      templateId: '',
      taskId: '',

      addRow: () => set((s) => ({ rows: [...s.rows, { id: uid(), cells: {} }] })),

      removeRow: (id) => set((s) => ({ rows: s.rows.filter((r) => r.id !== id) })),

      setCell: (rowId, colId, text) =>
        set((s) => ({
          rows: s.rows.map((r) =>
            r.id === rowId ? { ...r, cells: { ...r.cells, [colId]: text } } : r
          ),
        })),

      addColumn: (calculated) =>
        set((s) => {
          if (s.columns.length >= MAX_COLUMNS) return s;
          const col: Column = {
            id: uid(),
            name: '',
            unit: '',
            formula: calculated ? 'A' : '',
            calculated,
          };
          return { columns: [...s.columns, col] };
        }),

      removeColumn: (id) => set((s) => ({ columns: s.columns.filter((c) => c.id !== id) })),

      updateColumn: (id, patch) =>
        set((s) => ({
          columns: s.columns.map((c) => (c.id === id ? { ...c, ...patch } : c)),
        })),

      applyTemplate: (t) => set(fromTemplate(t)),

      setTask: (id) => set({ taskId: id }),

      clearReadings: () =>
        set((s) => ({ rows: s.rows.map((r) => ({ id: r.id, cells: {} })) })),

      newTable: () => set({ columns: [], rows: [], templateId: '' }),
    }),
    // version 2: tables now start blank, so the older saved table is dropped
    { name: 'vlabx-labbook', version: 2 }
  )
);