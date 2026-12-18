import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { ITEMS, randomSecret } from './items';
import { emptyReport, type Report } from './report';
import { useBench } from '../labs/electricity/benchStore';
import { useBook } from '../labbook/labbookStore';
import { usePaper } from '../labbook/paperStore';

export type Step = 'task' | 'plan' | 'bench' | 'results' | 'graph' | 'analysis' | 'handin';

interface ItemState {
  itemId: string | null;
  step: Step;
  exam: boolean;
  startedAt: number | null;
  handedInAt: number | null;
  report: Report;
  planChecked: boolean;
  writeUpChecked: boolean;
  secrets: Record<string, number>; // hidden values for this attempt
  choose: (id: string, exam: boolean) => void;
  setStep: (step: Step) => void;
  setReport: (patch: Partial<Report>) => void;
  checkPlanNow: () => void;
  checkWriteUpNow: () => void;
  handIn: () => void;
  leave: () => void;
}

export const useItem = create<ItemState>()(
  persist(
    (set) => ({
      itemId: null,
      step: 'task',
      exam: false,
      startedAt: null,
      handedInAt: null,
      report: { ...emptyReport },
      planChecked: false,
      writeUpChecked: false,
      secrets: {},

      // Starting a practical gives a fresh bench, a blank lab book and a new hidden value
      choose: (id, exam) => {
        const item = ITEMS.find((i) => i.id === id);
        if (!item) return;
        const secrets: Record<string, number> = {};
        for (const a of item.apparatus) {
          if (a.secret) secrets[a.id] = randomSecret(a.secret);
        }
        useBench.getState().clearBench();
        useBook.getState().newTable();
        useBook.getState().setTask(item.taskId);
        usePaper.getState().reset();
        set({
          itemId: id, step: 'task', exam,
          startedAt: exam ? Date.now() : null, handedInAt: null,
          report: { ...emptyReport }, planChecked: false, writeUpChecked: false, secrets,
        });
      },

      setStep: (step) => set({ step }),
      setReport: (patch) =>
        set((s) => ({ report: { ...s.report, ...patch }, planChecked: false, writeUpChecked: false })),
      checkPlanNow: () => set({ planChecked: true }),
      checkWriteUpNow: () => set({ writeUpChecked: true }),
      handIn: () => set({ handedInAt: Date.now() }),

      leave: () =>
        set({
          itemId: null, step: 'task', exam: false, startedAt: null, handedInAt: null,
          report: { ...emptyReport }, planChecked: false, writeUpChecked: false, secrets: {},
        }),
    }),
    // version 3: the practical now follows the full report in the guide
    { name: 'vlabx-item', version: 3 }
  )
);