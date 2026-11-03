import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Line, Pt, ScaleMark, Triangle, XAxis, YAxis } from './paper';

export type Tool = 'xaxis' | 'yaxis' | 'scale' | 'plot' | 'line' | 'triangle';

export interface PaperData {
  xColId: string;
  yColId: string;
  graphTitle: string;
  xTitle: string;
  yTitle: string;
  xAxis: XAxis | null;
  yAxis: YAxis | null;
  marks: ScaleMark[]; // the numbers the student wrote on the axes
  points: Pt[];
  line: Line | null;
  tri: Triangle | null;
  answer: string;
  answerUnit: string;
  intercept: string;
  tool: Tool;
  checked: boolean; // is the marking showing?
}

const empty: PaperData = {
  xColId: '', yColId: '', graphTitle: '', xTitle: '', yTitle: '',
  xAxis: null, yAxis: null, marks: [],
  points: [], line: null, tri: null,
  answer: '', answerUnit: '', intercept: '',
  tool: 'xaxis', checked: false,
};

interface PaperState extends PaperData {
  patch: (d: Partial<PaperData>) => void;
  reset: () => void;
}

export const usePaper = create<PaperState>()(
  persist(
    (set) => ({
      ...empty,
      // Any change hides the old marking, so the student must press Check again
      patch: (d) => set({ ...d, checked: d.checked ?? false }),
      reset: () => set({ ...empty }),
    }),
    // version 2: the layout changed, so older saved graph paper is dropped
    { name: 'vlabx-paper', version: 2 }
  )
);