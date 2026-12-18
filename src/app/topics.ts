export type TopicId = 'electricity' | 'light' | 'mechanics' | 'heat';

export interface Topic {
  id: TopicId;
  name: string;
  ready: boolean;
  planned: string; // shown on the "coming soon" page
}

export const TOPICS: Topic[] = [
  { id: 'electricity', name: 'Electricity', ready: true, planned: '' },
  { id: 'light', name: 'Light', ready: true, planned: '' },
  {
    id: 'mechanics', name: 'Mechanics', ready: false,
    planned: 'simple pendulum, Hooke’s law with springs, moments on a metre rule, and density.',
  },
  {
    id: 'heat', name: 'Heat', ready: false,
    planned: 'specific heat capacity, cooling curves, and thermometers.',
  },
];