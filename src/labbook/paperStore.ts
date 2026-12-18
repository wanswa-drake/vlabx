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
  xLow: string;       // lowest and highest readings for each axis, typed by the student
  xHigh: string;
  yLow: string;
  yHigh: string;
  fromZero: boolean;  // start the axes at zero
  marks: ScaleMark[]; // the numbers written on the axes
  points: Pt[];
  line: Line | null;
  tri: Triangle | null;
  answer: string;
  answerUnit: string;
  intercept: string;
  tool: Tool;
  checked: boolean;   // is the marking showing?
}

const empty: PaperData = {
  xColId: '', yColId: '', graphTitle: '', xTitle: '', yTitle: '',
  xAxis: null, yAxis: null,
  xLow: '', xHigh: '', yLow: '', yHigh: '', fromZero: true,
  marks: [], points: [], line: null, tri: null,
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
    // version 3: the scale is now worked out from the highest and lowest readings
    { name: 'vlabx-paper', version: 3 }
  )
);