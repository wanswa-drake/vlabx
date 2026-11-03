import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface SettingsState {
  practical: boolean; // practical mode: nothing is automatic
  setPractical: (on: boolean) => void;
}

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      practical: true,
      setPractical: (on) => set({ practical: on }),
    }),
    { name: 'vlabx-settings' }
  )
);