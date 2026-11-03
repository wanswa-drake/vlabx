import type { TopicId } from '../topics';

export interface QuantityRule {
  key: string;
  label: string;                       // used in the feedback, e.g. "current"
  names: string[];                     // accepted headings: lower case, no spaces or dots
  units: string[];                     // accepted units: lower case, no spaces
  maxDecimals: Record<string, number>; // most decimal places the instrument allows, by unit
}

export interface DerivedRule {
  label: string;
  names: string[];                           // accepted headings for the column
  needs: string[];                           // keys of the quantities it is worked out from
  compute: (v: Record<string, number>) => number;
}

export interface Task {
  id: string;
  topic: TopicId | null;
  title: string;
  aim: string;
  quantities: QuantityRule[];
  independent: string | null; // the quantity the student changes
  minReadings: number;
  minRatio: number;           // the changed quantity should vary by at least this factor
  derived: DerivedRule[];
}

const OHM: Task = {
  id: 'ohm',
  topic: 'electricity',
  title: 'Resistance of a resistor',
  aim:
    'Investigate how the current through a resistor depends on the potential difference across it, ' +
    'and use your results to find the resistance of the resistor.',
  quantities: [
    {
      key: 'V',
      label: 'potential difference (voltage)',
      names: ['v', 'voltage', 'pd', 'potentialdifference'],
      units: ['v', 'volt', 'volts', 'mv'],
      maxDecimals: { v: 2, volt: 2, volts: 2, mv: 0 },
    },
    {
      key: 'I',
      label: 'current',
      names: ['i', 'current'],
      units: ['a', 'amp', 'amps', 'ampere', 'amperes', 'ma'],
      maxDecimals: { a: 3, amp: 3, amps: 3, ampere: 3, amperes: 3, ma: 1 },
    },
  ],
  independent: 'V',
  minReadings: 5,
  minRatio: 2,
  derived: [
    { label: 'resistance', names: ['r', 'resistance'], needs: ['V', 'I'], compute: (v) => v.V / v.I },
  ],
};

const LENS: Task = {
  id: 'lens',
  topic: 'light',
  title: 'Focal length of a convex lens',
  aim:
    'Find the focal length of the convex lens by measuring the distance from the object to the lens ' +
    'and from the lens to the sharp image on the screen, for several positions of the object.',
  quantities: [
    {
      key: 'u',
      label: 'object distance',
      names: ['u', 'objectdistance'],
      units: ['cm', 'mm', 'm'],
      maxDecimals: { cm: 1, mm: 0, m: 3 },
    },
    {
      key: 'v',
      label: 'image distance',
      names: ['v', 'imagedistance'],
      units: ['cm', 'mm', 'm'],
      maxDecimals: { cm: 1, mm: 0, m: 3 },
    },
  ],
  independent: 'u',
  minReadings: 5,
  minRatio: 1.5,
  derived: [
    { label: '1/u', names: ['1/u', '1÷u', 'u⁻¹', 'u^-1'], needs: ['u'], compute: (v) => 1 / v.u },
    { label: '1/v', names: ['1/v', '1÷v', 'v⁻¹', 'v^-1'], needs: ['v'], compute: (v) => 1 / v.v },
    {
      label: 'focal length',
      names: ['f', 'focallength'],
      needs: ['u', 'v'],
      compute: (v) => (v.u * v.v) / (v.u + v.v),
    },
  ],
};

const FREE: Task = {
  id: 'free',
  topic: null,
  title: 'My own investigation',
  aim: 'Decide what to measure, then design your own table of results.',
  quantities: [],
  independent: null,
  minReadings: 5,
  minRatio: 1,
  derived: [],
};

export const TASKS: Task[] = [OHM, LENS, FREE];

export const taskForTopic = (topic: TopicId): Task =>
  TASKS.find((t) => t.topic === topic) ?? FREE;