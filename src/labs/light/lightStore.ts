import { create } from 'zustand';
import { RAIL_CM } from './optics';

export type LightKind = 'object' | 'lens' | 'screen';

const DEFAULT_POS: Record<LightKind, number> = { object: 10, lens: 40, screen: 80 };

interface LightState {
  positions: Partial<Record<LightKind, number>>; // cm along the rail
  focalLength: number;                           // metres, hidden unless Teacher view is on
  showRays: boolean;
  teacherView: boolean;
  place: (kind: LightKind) => void;
  move: (kind: LightKind, cm: number) => void;
  remove: (kind: LightKind) => void;
  setFocalLength: (m: number) => void;
  setShowRays: (on: boolean) => void;
  setTeacherView: (on: boolean) => void;
  reset: () => void;
}

// Carriers slide in steps of 0.1 cm, like reading a real scale
const clampCm = (cm: number) => Math.max(0, Math.min(RAIL_CM, Math.round(cm * 10) / 10));

export const useLight = create<LightState>((set) => ({
  positions: {},
  focalLength: 0.125,
  showRays: false,
  teacherView: false,

  place: (kind) =>
    set((s) => ({ positions: { ...s.positions, [kind]: DEFAULT_POS[kind] } })),

  move: (kind, cm) =>
    set((s) => ({ positions: { ...s.positions, [kind]: clampCm(cm) } })),

  remove: (kind) =>
    set((s) => {
      const next = { ...s.positions };
      delete next[kind];
      return { positions: next };
    }),

  setFocalLength: (m) => set({ focalLength: m }),
  setShowRays: (on) => set({ showRays: on }),
  setTeacherView: (on) => set({ teacherView: on }),
  reset: () => set({ positions: {} }),
}));