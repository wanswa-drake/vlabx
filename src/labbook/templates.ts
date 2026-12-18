import type { TopicId } from '../app/topics';

export interface TemplateColumn {
  name: string;
  unit: string;
  note: string;
  formula?: string; // used only in guided mode
}

export interface Template {
  id: string;
  title: string;
  topic: TopicId | null; // the topic it suits best, or null for any
  description: string;
  columns: TemplateColumn[];
}

export const TEMPLATES: Template[] = [
  {
    id: 'ohm',
    title: 'Ohm’s law',
    topic: 'electricity',
    description: 'Voltage, current and resistance',
    columns: [
      { name: 'V', unit: 'V', note: 'Voltage across the resistor (from the voltmeter)' },
      { name: 'I', unit: 'A', note: 'Current through the resistor (from the ammeter)' },
      { name: 'R', unit: 'Ω', note: 'Work it out: V ÷ I', formula: 'A/B' },
    ],
  },
  {
    id: 'lens',
    title: 'Convex lens',
    topic: 'light',
    description: 'Object distance, image distance and their reciprocals',
    columns: [
      { name: 'u', unit: 'cm', note: 'Distance from the object to the lens' },
      { name: 'v', unit: 'cm', note: 'Distance from the lens to the sharp image on the screen' },
      { name: '1/u', unit: 'cm⁻¹', note: 'Work it out: 1 ÷ u', formula: '1/A' },
      { name: '1/v', unit: 'cm⁻¹', note: 'Work it out: 1 ÷ v', formula: '1/B' },
    ],
  },
  {
    id: 'blank',
    title: 'Blank table',
    topic: null,
    description: 'Name your own columns',
    columns: [
      { name: '', unit: '', note: '' },
      { name: '', unit: '', note: '' },
    ],
  },
];

export const templateForTopic = (topic: TopicId) => TEMPLATES.find((t) => t.topic === topic);