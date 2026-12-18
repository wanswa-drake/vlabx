export type Quantity =
  | 'resistance' | 'voltage' | 'current' | 'percent'
  | 'length' | 'illuminance' | 'temperature' | 'resistivity';

export interface UnitOption {
  symbol: string;
  factor: number; // how many base units (Ω, V, A, m, lx, °C, Ω m) one of this unit equals
}

export const UNITS: Record<Quantity, UnitOption[]> = {
  resistance: [
    { symbol: 'Ω', factor: 1 },
    { symbol: 'kΩ', factor: 1e3 },
    { symbol: 'MΩ', factor: 1e6 },
  ],
  voltage: [
    { symbol: 'mV', factor: 1e-3 },
    { symbol: 'V', factor: 1 },
    { symbol: 'kV', factor: 1e3 },
  ],
  current: [
    { symbol: 'µA', factor: 1e-6 },
    { symbol: 'mA', factor: 1e-3 },
    { symbol: 'A', factor: 1 },
  ],
  percent: [{ symbol: '%', factor: 0.01 }],
  length: [
    { symbol: 'mm', factor: 1e-3 },
    { symbol: 'cm', factor: 1e-2 },
    { symbol: 'm', factor: 1 },
  ],
  illuminance: [
    { symbol: 'lx', factor: 1 },
    { symbol: 'klx', factor: 1e3 },
  ],
  temperature: [{ symbol: '°C', factor: 1 }],
  resistivity: [
    { symbol: 'nΩ m', factor: 1e-9 },
    { symbol: 'µΩ m', factor: 1e-6 },
    { symbol: 'Ω m', factor: 1 },
  ],
};

// Pick the most natural unit for a value, e.g. 4700 Ω -> kΩ, 0.3 A -> mA
export function bestUnitIndex(value: number, q: Quantity): number {
  const units = UNITS[q];
  const abs = Math.abs(value);
  let idx = 0;
  for (let i = 0; i < units.length; i++) {
    if (abs >= units[i].factor) idx = i;
  }
  return idx;
}

export function formatValue(value: number, q: Quantity): string {
  const u = UNITS[q][bestUnitIndex(value, q)];
  return `${Number((value / u.factor).toPrecision(3))} ${u.symbol}`;
}

// Meter-style reading: shown in the unit that suits the meter's range
export function formatReading(value: number, range: number, q: Quantity): string {
  const u = UNITS[q][bestUnitIndex(range, q)];
  const v = Math.abs(value) < range * 1e-6 ? 0 : value;
  return `${Number((v / u.factor).toPrecision(3))} ${u.symbol}`;
}