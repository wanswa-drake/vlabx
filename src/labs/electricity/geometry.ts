import { CATALOG } from './catalog';
import { formatReading, formatValue } from '../../shared/units';
import type { PlacedComponent, PortRef } from './benchStore';
import type { ComponentResult } from './solver';

export interface Point { x: number; y: number; }

export function portPosition(c: PlacedComponent, portId: string): Point | null {
  const port = CATALOG[c.type].ports.find((p) => p.id === portId);
  return port ? { x: c.x + port.x, y: c.y + port.y } : null;
}

// Nearest terminal within `radius` of a point, if any
export function findPortAt(
  components: PlacedComponent[], x: number, y: number, radius = 16
): PortRef | null {
  let best: PortRef | null = null;
  let bestDist = radius;
  for (const c of components) {
    for (const p of CATALOG[c.type].ports) {
      const d = Math.hypot(c.x + p.x - x, c.y + p.y - y);
      if (d <= bestDist) {
        bestDist = d;
        best = { componentId: c.id, portId: p.id };
      }
    }
  }
  return best;
}

// A lead that sags slightly, like a real wire
export function wirePath(a: Point, b: Point): string {
  const dist = Math.hypot(b.x - a.x, b.y - a.y);
  const sag = Math.min(50, dist * 0.2);
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2 + sag;
  return `M ${a.x} ${a.y} Q ${mx} ${my} ${b.x} ${b.y}`;
}

export function describePort(components: PlacedComponent[], ref: PortRef): string {
  const c = components.find((x) => x.id === ref.componentId);
  if (!c) return 'Unknown';
  const port = CATALOG[c.type].ports.find((p) => p.id === ref.portId);
  return `${CATALOG[c.type].name} (${port?.label ?? '?'})`;
}

// Text shown under each piece of apparatus on the bench.
// A hidden value (an unknown to find) is never shown.
export function componentLabel(c: PlacedComponent, res?: ComponentResult): string {
  const hid = (key: string) => !!c.hidden?.includes(key);
  switch (c.type) {
    case 'battery': return formatValue(c.values.voltage, 'voltage');
    case 'resistor':
      return hid('resistance') ? 'R' : formatValue(c.values.resistance, 'resistance');
    case 'rheostat':
      return `${formatValue(c.values.maxResistance, 'resistance')} max, ${Math.round(c.values.position * 100)}%`;
    case 'bulb':
      if (c.blown) return 'BLOWN';
      if (hid('ratedVoltage') || hid('ratedCurrent')) return 'Torch bulb';
      return `${formatValue(c.values.ratedVoltage, 'voltage')}, ${formatValue(c.values.ratedCurrent, 'current')}`;
    case 'fuse':
      return c.blown ? 'BLOWN' : formatValue(c.values.ratedCurrent, 'current');
    case 'ldr': return formatValue(c.values.light, 'illuminance');
    case 'thermistor': return formatValue(c.values.temperature, 'temperature');
    case 'resistancewire':
      return hid('diameter')
        ? formatValue(c.values.length, 'length')
        : `${formatValue(c.values.length, 'length')}, ${formatValue(c.values.diameter, 'length')}`;
    case 'slidewire':
      return `contact ${formatValue(c.values.position, 'length')} from A`;
    case 'ammeter':
      return res ? formatReading(res.reading, c.values.range, 'current') : '';
    case 'voltmeter':
      return res ? formatReading(res.reading, c.values.range, 'voltage') : '';
    case 'galvanometer':
      return res ? formatReading(res.reading, c.values.range, 'current') : '';
    default: return '';
  }
}