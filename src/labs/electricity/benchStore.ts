import { create } from 'zustand';
import { CATALOG, type ComponentType } from './catalog';
import { WIRE_COLORS } from './bench-utils';

export interface PlacedComponent {
  id: string;
  type: ComponentType;
  x: number;
  y: number;
  values: Record<string, number>; // property values in SI units
  closed: boolean;                // used by switches
  blown: boolean;                 // used by bulbs and fuses
  hidden?: string[];              // property keys the student cannot see (an unknown to find)
  fixed?: string[];               // property keys shown but not changeable
  tag?: string;                   // which line of the apparatus list this came from
}

export interface PortRef { componentId: string; portId: string; }

export interface Wire { id: string; from: PortRef; to: PortRef; color: string; }

export interface AddInit {
  values?: Record<string, number>;
  hidden?: string[];
  fixed?: string[];
  tag?: string;
}

interface BenchState {
  components: PlacedComponent[];
  wires: Wire[];
  selectedId: string | null;
  addComponent: (type: ComponentType, x: number, y: number, init?: AddInit) => void;
  moveComponent: (id: string, x: number, y: number) => void;
  setValue: (id: string, key: string, value: number) => void;
  toggleSwitch: (id: string) => void;
  blowBulb: (id: string) => void;
  repairBulb: (id: string) => void;
  addWire: (from: PortRef, to: PortRef) => void;
  setWireColor: (id: string, color: string) => void;
  select: (id: string | null) => void;
  removeSelected: () => void;
  clearBench: () => void;
}

const defaultValues = (type: ComponentType): Record<string, number> =>
  Object.fromEntries(CATALOG[type].props.map((p) => [p.key, p.default]));

const samePort = (a: PortRef, b: PortRef) =>
  a.componentId === b.componentId && a.portId === b.portId;

// Wires touching a negative terminal start black, the rest red
const isNegative = (components: PlacedComponent[], ref: PortRef) => {
  const c = components.find((x) => x.id === ref.componentId);
  const port = c ? CATALOG[c.type].ports.find((p) => p.id === ref.portId) : undefined;
  return port?.label === '−';
};

export const useBench = create<BenchState>((set) => ({
  components: [],
  wires: [],
  selectedId: null,

  addComponent: (type, x, y, init) => {
    const id = crypto.randomUUID();
    set((s) => ({
      components: [
        ...s.components,
        {
          id, type, x, y,
          values: { ...defaultValues(type), ...init?.values },
          closed: false, blown: false,
          hidden: init?.hidden, fixed: init?.fixed, tag: init?.tag,
        },
      ],
      selectedId: id,
    }));
  },

  moveComponent: (id, x, y) =>
    set((s) => ({
      components: s.components.map((c) => (c.id === id ? { ...c, x, y } : c)),
    })),

  setValue: (id, key, value) =>
    set((s) => ({
      components: s.components.map((c) =>
        c.id === id ? { ...c, values: { ...c.values, [key]: value } } : c
      ),
    })),

  toggleSwitch: (id) =>
    set((s) => ({
      components: s.components.map((c) => (c.id === id ? { ...c, closed: !c.closed } : c)),
    })),

  blowBulb: (id) =>
    set((s) => ({
      components: s.components.map((c) => (c.id === id ? { ...c, blown: true } : c)),
    })),

  repairBulb: (id) =>
    set((s) => ({
      components: s.components.map((c) => (c.id === id ? { ...c, blown: false } : c)),
    })),

  addWire: (from, to) =>
    set((s) => {
      if (samePort(from, to)) return s;
      const duplicate = s.wires.some(
        (w) => (samePort(w.from, from) && samePort(w.to, to)) ||
               (samePort(w.from, to) && samePort(w.to, from))
      );
      if (duplicate) return s;
      const black = isNegative(s.components, from) || isNegative(s.components, to);
      const id = crypto.randomUUID();
      const color = black ? WIRE_COLORS[1].hex : WIRE_COLORS[0].hex;
      return { wires: [...s.wires, { id, from, to, color }], selectedId: id };
    }),

  setWireColor: (id, color) =>
    set((s) => ({ wires: s.wires.map((w) => (w.id === id ? { ...w, color } : w)) })),

  select: (id) => set({ selectedId: id }),

  removeSelected: () =>
    set((s) => {
      const id = s.selectedId;
      if (!id) return s;
      if (s.components.some((c) => c.id === id)) {
        return {
          components: s.components.filter((c) => c.id !== id),
          wires: s.wires.filter((w) => w.from.componentId !== id && w.to.componentId !== id),
          selectedId: null,
        };
      }
      return { wires: s.wires.filter((w) => w.id !== id), selectedId: null };
    }),

  clearBench: () => set({ components: [], wires: [], selectedId: null }),
}));