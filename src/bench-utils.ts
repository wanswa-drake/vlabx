export const BENCH_W = 1200;
export const BENCH_H = 760;
export const GRID = 20;
export const SNAP = 10;

export const snap = (v: number) => Math.round(v / SNAP) * SNAP;
export const clamp = (v: number, min: number, max: number) =>
  Math.max(min, Math.min(max, v));

export const WIRE_COLORS = [
  { name: 'Red', hex: '#dc2626' },
  { name: 'Black', hex: '#1f2937' },
  { name: 'Blue', hex: '#2563eb' },
  { name: 'Green', hex: '#16a34a' },
  { name: 'Yellow', hex: '#ca8a04' },
];