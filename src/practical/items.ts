import type { ComponentType } from '../labs/electricity/catalog';
import type { TopicId } from '../app/topics';
import { SWG28_DIAMETER, RESISTIVITY_DIAMETER, bulbFilamentTruth } from './truth';

export interface SecretSpec {
  key: string; // the property to hide, for example "resistivity"
  min: number;
  max: number;
  step: number;
}

// One line of the apparatus list, worded as in the practical paper
export interface ApparatusLine {
  id: string;
  name: string;
  type: ComponentType;
  count: number;
  keywords: string[]; // words that show the learner listed this item
  values?: Record<string, number>;
  fixed?: string[];   // shown, but the student cannot change them
  hidden?: string[];  // not shown: an unknown to find
  secret?: SecretSpec;
  note?: string;
}

export interface AnswerUnit {
  names: string[]; // accepted spellings, lower case with no spaces
  factor: number;  // value in this unit = true value x factor
  show: string;    // how to display it
}

export interface AnswerSpec {
  label: string;
  truth: (secrets: Record<string, number>) => number;
  units: AnswerUnit[];
  tolerance?: { full: number; part: number }; // default 5% for full marks and 10% for half
}

export interface Hint { text: string; words: string[]; }

// What the guide's model response looks like
export interface ModelResponse {
  aim: string;
  independent: string;
  dependent: string;
  controlled: string;
  hypothesis: string;
  apparatus: string;
  procedure: string[];
  working: string;
  conclusion: string;
}

export interface PracticalItem {
  id: string;
  topic: TopicId;
  title: string;
  scenario: string;
  task: string;
  hint: string | null;
  diagram: 'bulb-filament' | 'resistivity' | null;
  apparatus: ApparatusLine[];
  taskId: string;                                 // which table feedback applies (see labbook/tasks.ts)
  aimWords: string[];                             // words an aim should contain
  procedure: { label: string; words: string[] }[]; // what a good procedure mentions
  expect: {
    independent: string[];
    dependent: string[];
    controlled: string[];
    prediction: string[];
  };
  answer: AnswerSpec;
  guide: { errors: Hint[]; precautions: Hint[] };
  model: ModelResponse;
}

// A random value, so every learner gets a different unknown
export function randomSecret(s: SecretSpec): number {
  const steps = Math.round((s.max - s.min) / s.step);
  const k = Math.floor(Math.random() * (steps + 1));
  return Number((s.min + k * s.step).toPrecision(8));
}

// Worked scientific investigation 3 in the guide
const BULB_FILAMENT: PracticalItem = {
  id: 'bulb-filament',
  topic: 'electricity',
  title: 'The dim torch bulbs',
  scenario:
    'A school was supplied with bulbs for laboratory use. When the laboratory technician tested the bulbs, ' +
    'he found that they could light when connected to two dry cells, but they produced dim light. He then ' +
    'tested some of the bulbs that had been supplied earlier. He also checked the newer bulbs and realised ' +
    'that they did not have specifications on them. He observed that their filaments were not of the same ' +
    'size as those of the older bulbs. This made him doubt whether the filaments of the newer bulbs had the ' +
    'recommended resistance. However, he was very busy, so the technician selected one of the bulbs and gave ' +
    'it to a learner to determine the resistance of its filament.',
  task:
    'As a physics learner and using the experimental set-up shown, and assuming you are the learner who was ' +
    'selected by the laboratory technician, carry out a scientific investigation to determine the resistance ' +
    'of the bulb filament of the simple bulb.',
  hint: 'I = (1/r) V',
  diagram: 'bulb-filament',
  apparatus: [
    {
      id: 'cells', name: '2 dry cells in a double cell holder', type: 'battery', count: 1,
      keywords: ['cell'],
      values: { voltage: 3, internalResistance: 1 }, fixed: ['voltage'], hidden: ['internalResistance'],
    },
    { id: 'switch', name: '1 switch', type: 'switch', count: 1, keywords: ['switch'] },
    {
      id: 'ammeter', name: '1 ammeter (0 to 1 A)', type: 'ammeter', count: 1, keywords: ['ammeter'],
      values: { range: 1 }, fixed: ['range', 'internalResistance'],
    },
    {
      id: 'voltmeter', name: '1 voltmeter (0 to 3 V)', type: 'voltmeter', count: 1, keywords: ['voltmeter'],
      values: { range: 3 }, fixed: ['range', 'internalResistance'],
    },
    {
      id: 'bulb', name: '1 torch bulb', type: 'bulb', count: 1, keywords: ['bulb'],
      values: { ratedVoltage: 2.5 }, hidden: ['ratedVoltage', 'ratedCurrent'],
      secret: { key: 'ratedCurrent', min: 0.15, max: 0.4, step: 0.01 },
    },
    {
      id: 'wire', name: '1 constantan wire SWG 28, fixed on a metre rule with Sellotape, with a sliding contact',
      type: 'slidewire', count: 1, keywords: ['wire', 'constantan'],
      values: { length: 1, position: 0.2, diameter: SWG28_DIAMETER, resistivity: 4.9e-7 },
      fixed: ['length'], hidden: ['diameter', 'resistivity'],
      note: 'Set the length x with the sliding contact: type it in the Inspector.',
    },
  ],
  taskId: 'bulb',
  aimWords: ['resistance', 'filament', 'bulb'],
  procedure: [
    { label: 'how the apparatus is set up', words: ['connect', 'set up', 'arrange', 'circuit'] },
    { label: 'closing the switch to take readings', words: ['close', 'switch'] },
    { label: 'reading the ammeter and the voltmeter', words: ['read', 'reading'] },
    { label: 'changing the length x with the sliding contact', words: ['length', 'distance', 'slide', 'move', 'contact'] },
    { label: 'opening the switch after each reading', words: ['open'] },
    { label: 'repeating for other values', words: ['repeat', 'again'] },
    { label: 'recording the readings in a table', words: ['table', 'tabulate', 'record'] },
    { label: 'plotting the graph', words: ['graph', 'plot'] },
    { label: 'working out the slope', words: ['slope', 'gradient'] },
  ],
  expect: {
    independent: ['length', 'distance', 'sliding contact', 'jockey', 'position'],
    dependent: ['current', 'voltage', 'p.d', 'pd', 'ammeter', 'voltmeter'],
    controlled: ['temperature', 'filament', 'bulb', 'cells', 'supply'],
    prediction: ['resistance', 'ω', 'ohm', 'increase', 'proportional', 'directly', 'constant'],
  },
  answer: {
    label: 'the resistance of the bulb filament',
    truth: bulbFilamentTruth,
    units: [{ names: ['ω', 'ohm', 'ohms', 'v/a'], factor: 1, show: 'Ω' }],
    tolerance: { full: 0.1, part: 0.2 },
  },
  guide: {
    errors: [
      { text: 'Error in the current measurement: zero error or parallax when reading the ammeter.', words: ['ammeter', 'current measurement', 'current reading'] },
      { text: 'Error in the source voltage: the dry cells weaken as they are used.', words: ['source voltage', 'cells weaken', 'cell weaken', 'battery', 'voltage of the cell'] },
      { text: 'Poor contact where the sliding contact touches the wire.', words: ['contact', 'jockey', 'crocodile'] },
      { text: 'The filament heats up and its resistance changes.', words: ['heat', 'temperature', 'warm', 'hot'] },
      { text: 'Inaccurate measurement of the length x on the metre rule (parallax).', words: ['parallax', 'metre rule', 'meter rule', 'length'] },
      { text: 'Zero error of the voltmeter.', words: ['voltmeter', 'zero error'] },
    ],
    precautions: [
      { text: 'Open the switch after each reading so that the filament and the wire do not heat up.', words: ['open the switch', 'switch off', 'heat', 'temperature'] },
      { text: 'Check the meters for zero error before starting.', words: ['zero error', 'zero'] },
      { text: 'Connect the ammeter in series and the voltmeter in parallel, with the correct polarity.', words: ['polarity', 'series', 'parallel', 'correct terminal'] },
      { text: 'Read each scale with the eye directly in front of the needle, to avoid parallax.', words: ['parallax', 'eye', 'perpendicular', 'directly'] },
      { text: 'Press the sliding contact gently on a clean part of the wire and keep the connections tight.', words: ['gentle', 'clean', 'tight', 'firm', 'press'] },
    ],
  },
  model: {
    aim: 'An experiment to determine the resistance of the filament of the torch bulb.',
    independent: 'Length, x.',
    dependent: 'Current I and voltage V.',
    controlled: 'Temperature of the bulb filament.',
    hypothesis: 'The resistance of the bulb filament is 1 Ω.',
    apparatus:
      '2 dry cells, 1 ammeter (0 to 1 A), 1 voltmeter (0 to 3 V), 1 torch bulb, constantan wire SWG 28, ' +
      'connecting wires, 1 switch, 1 metre rule, 2 pieces of Sellotape, 2 crocodile clips and a double cell holder.',
    procedure: [
      'The bare wire P is fixed on the metre rule using the pieces of Sellotape provided.',
      'The circuit is connected as shown in the figure.',
      'Starting with length x₀ = 1.000 m and x = 0.200 m, switch K is closed.',
      'The voltmeter reading V and the ammeter reading I are read and recorded.',
      'Switch K is then opened.',
      'Procedures (b) to (e) are repeated for values of x = 0.300, 0.400, 0.500 and 0.600 m.',
      'The results obtained are recorded in a suitable table.',
      'A graph of 1/I against 1/V is plotted.',
      'The slope S of the graph is calculated.',
      'The resistance r of the bulb filament is then calculated from r = S.',
    ],
    working: 'From the graph, S = (12.6 − 5.7) ÷ (10.1 − 1.1) = 0.77 Ω, so r = S = 0.77 Ω. (The guide’s own readings.)',
    conclusion:
      'The value of the slope from the graph is the resistance of the filament. If it equals the hypothesised value ' +
      'the hypothesis is qualified; if it is different, the hypothesis is disqualified.',
  },
};

// Trial scenario 3 in the guide
const WIRE_RESISTIVITY: PracticalItem = {
  id: 'wire-resistivity',
  topic: 'electricity',
  title: 'The phone charging wire',
  scenario:
    'A mechanic received a phone with a charging problem. When he assessed the phone, he realised that one of ' +
    'the wires on the charging system was disconnected. The phone owner said the problem started when the ' +
    'phone fell down. The mechanic replaced the disconnected wire with another one, but the phone could still ' +
    'not charge. He reconnected the wire he had removed, and to his surprise the phone started charging. His ' +
    'fellow mechanics told him that it was because wires have different resistivities, and that the best wires ' +
    'for charging systems are those with low resistivity. The mechanic therefore decided to determine the ' +
    'resistivity of each type of wire in his workshop, but he did not have sufficient understanding of how to ' +
    'carry this out.',
  task:
    'As a learner of physics and assuming you are the phone technician, carry out a scientific investigation ' +
    'to determine the resistivity of the specimen wire provided.',
  hint: 'V/I = (ρ / 2.04 × 10⁻⁷) l, where ρ is the resistivity.',
  diagram: 'resistivity',
  apparatus: [
    {
      id: 'cell', name: '1 dry cell in a single cell holder', type: 'battery', count: 1, keywords: ['cell'],
      values: { voltage: 1.5, internalResistance: 0.5 }, fixed: ['voltage'], hidden: ['internalResistance'],
    },
    {
      id: 'ammeter', name: '1 ammeter (0 to 1 A)', type: 'ammeter', count: 1, keywords: ['ammeter'],
      values: { range: 1 }, fixed: ['range', 'internalResistance'],
    },
    {
      id: 'voltmeter', name: '1 voltmeter (0 to 3 V)', type: 'voltmeter', count: 1, keywords: ['voltmeter'],
      values: { range: 3 }, fixed: ['range', 'internalResistance'],
    },
    {
      id: 'wire', name: '1 piece of constantan wire SWG 30, 120 cm long, fixed on a metre rule, with a sliding contact',
      type: 'slidewire', count: 1, keywords: ['wire', 'constantan'],
      values: { length: 1.2, position: 0.5, diameter: RESISTIVITY_DIAMETER, resistivity: 4.9e-7 },
      fixed: ['length'], hidden: ['diameter', 'resistivity'],
      secret: { key: 'resistivity', min: 4e-7, max: 1.2e-6, step: 1e-8 },
      note: 'Set the length l with the sliding contact: type it in the Inspector.',
    },
    {
      id: 'resistor', name: '1 resistor of 2 Ω', type: 'resistor', count: 1, keywords: ['resistor', '2 ω', '2ω', '2 ohm'],
      values: { resistance: 2 }, fixed: ['resistance'],
    },
    { id: 'switch', name: '1 switch', type: 'switch', count: 1, keywords: ['switch'] },
  ],
  taskId: 'resistivity',
  aimWords: ['resistivity', 'wire'],
  procedure: [
    { label: 'how the apparatus is set up', words: ['connect', 'set up', 'arrange', 'circuit'] },
    { label: 'closing the switch to take readings', words: ['close', 'switch'] },
    { label: 'reading the ammeter and the voltmeter', words: ['read', 'reading'] },
    { label: 'changing the length l with the sliding contact', words: ['length', 'contact', 'move', 'slide'] },
    { label: 'opening the switch after each reading', words: ['open'] },
    { label: 'repeating for other values', words: ['repeat', 'again'] },
    { label: 'recording the readings in a table', words: ['table', 'tabulate', 'record'] },
    { label: 'plotting the graph of V/I against l', words: ['graph', 'plot'] },
    { label: 'working out the slope', words: ['slope', 'gradient'] },
  ],
  expect: {
    independent: ['length'],
    dependent: ['resistance', 'v/i', 'voltage', 'current', 'p.d', 'pd'],
    controlled: ['diameter', 'thickness', 'cross', 'area', 'material', 'temperature', 'same wire'],
    prediction: ['resistivity', 'ρ', 'ω', 'ohm', 'increase', 'proportional', 'directly'],
  },
  answer: {
    label: 'the resistivity of the wire',
    truth: (secrets) => secrets.wire,
    units: [{ names: ['ωm', 'ohmm', 'ω·m', 'ohm·m', 'ohm-m', 'ω.m'], factor: 1, show: 'Ω m' }],
  },
  guide: {
    errors: [
      { text: 'Poor contact where the sliding contact touches the wire.', words: ['contact', 'jockey', 'crocodile'] },
      { text: 'Parallax error when measuring the length l on the metre rule.', words: ['parallax', 'metre rule', 'meter rule', 'length'] },
      { text: 'The wire heats up when current flows for a long time, so its resistance increases.', words: ['heat', 'temperature', 'warm', 'hot'] },
      { text: 'Zero error of the ammeter or the voltmeter.', words: ['zero error', 'ammeter', 'voltmeter'] },
      { text: 'The wire is not perfectly uniform in thickness.', words: ['uniform', 'thickness', 'diameter'] },
    ],
    precautions: [
      { text: 'Open the switch after each reading so that the wire does not heat up.', words: ['open the switch', 'switch off', 'heat', 'temperature'] },
      { text: 'Keep the wire straight along the metre rule when measuring l.', words: ['straight', 'taut', 'tight'] },
      { text: 'Check the meters for zero error before starting.', words: ['zero error', 'zero'] },
      { text: 'Connect the meters with the correct polarity.', words: ['polarity', 'series', 'parallel', 'correct terminal'] },
      { text: 'Press the sliding contact gently on a clean part of the wire.', words: ['gentle', 'clean', 'press', 'firm'] },
    ],
  },
  model: {
    aim: 'An experiment to determine the resistivity of the specimen wire.',
    independent: 'Length, l, of the wire.',
    dependent: 'Potential difference V and current I, from which the resistance V/I is found.',
    controlled: 'Diameter (cross-sectional area) of the wire and its temperature.',
    hypothesis: 'The resistivity of the wire is 4.9 × 10⁻⁷ Ω m (the value for constantan).',
    apparatus:
      '1 dry cell, 1 ammeter (0 to 1 A), 1 voltmeter (0 to 3 V), 1 piece of constantan wire SWG 30 of length 120 cm, ' +
      '1 resistor of 2 Ω, 8 pieces of connecting wire, 1 switch, 1 metre rule, 2 pieces of Sellotape, ' +
      '2 crocodile clips and 1 single cell holder.',
    procedure: [
      'The wire is fixed on the metre rule using the pieces of Sellotape.',
      'The circuit is connected as shown in the figure.',
      'The sliding contact is placed at l = 0.200 m from A and the switch K is closed.',
      'The voltmeter reading V and the ammeter reading I are read and recorded.',
      'The switch K is then opened.',
      'The procedure is repeated for l = 0.400, 0.600, 0.800 and 1.000 m.',
      'The readings are recorded in a suitable table including the values of V/I.',
      'A graph of V/I against l is plotted.',
      'The slope S of the graph is calculated.',
      'The resistivity ρ is calculated from ρ = S × 2.04 × 10⁻⁷.',
    ],
    working: 'S = (y₂ − y₁) ÷ (x₂ − x₁) from two points far apart on the line, then ρ = S × 2.04 × 10⁻⁷ Ω m.',
    conclusion:
      'The resistivity found from the slope is compared with the hypothesised value. If they agree, the hypothesis ' +
      'is qualified; if not, it is disqualified.',
  },
};

export const ITEMS: PracticalItem[] = [BULB_FILAMENT, WIRE_RESISTIVITY];

export const itemsForTopic = (topic: TopicId) => ITEMS.filter((i) => i.topic === topic);