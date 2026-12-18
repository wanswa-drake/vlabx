import type { Quantity } from '../../shared/units';

export type ComponentType =
  | 'battery' | 'switch' | 'resistor' | 'rheostat' | 'bulb' | 'fuse'
  | 'ldr' | 'thermistor' | 'resistancewire' | 'slidewire'
  | 'ammeter' | 'voltmeter' | 'galvanometer';

export interface PortDef { id: string; x: number; y: number; label: string; }

// All values are stored in base units (Ω, V, A, m, lx, °C, Ω m). Sliders are stored as 0 to 1.
export interface PropDef {
  key: string;
  label: string;
  quantity: Quantity;
  default: number;
  min: number;
  max: number;
}

export interface ComponentDef {
  type: ComponentType;
  name: string;
  width: number;
  height: number;
  ports: PortDef[];
  props: PropDef[];
}

export const CATALOG: Record<ComponentType, ComponentDef> = {
  battery: {
    type: 'battery', name: 'Cell / Battery', width: 100, height: 50,
    ports: [
      { id: 'pos', x: 0, y: 25, label: '+' },
      { id: 'neg', x: 100, y: 25, label: '−' },
    ],
    props: [
      { key: 'voltage', label: 'Voltage (EMF)', quantity: 'voltage', default: 1.5, min: 0.1, max: 24 },
      { key: 'internalResistance', label: 'Internal resistance', quantity: 'resistance', default: 0.5, min: 0, max: 100 },
    ],
  },
  switch: {
    type: 'switch', name: 'Switch', width: 80, height: 40,
    ports: [
      { id: 'a', x: 0, y: 25, label: 'A' },
      { id: 'b', x: 80, y: 25, label: 'B' },
    ],
    props: [],
  },
  resistor: {
    type: 'resistor', name: 'Resistor', width: 100, height: 40,
    ports: [
      { id: 'a', x: 0, y: 20, label: 'A' },
      { id: 'b', x: 100, y: 20, label: 'B' },
    ],
    props: [
      { key: 'resistance', label: 'Resistance', quantity: 'resistance', default: 10, min: 0.1, max: 10e6 },
    ],
  },
  rheostat: {
    type: 'rheostat', name: 'Rheostat', width: 120, height: 70,
    ports: [
      { id: 'a', x: 0, y: 45, label: 'A' },
      { id: 'b', x: 120, y: 45, label: 'B' },
      { id: 'slider', x: 60, y: 0, label: 'S' },
    ],
    props: [
      { key: 'maxResistance', label: 'Maximum resistance', quantity: 'resistance', default: 20, min: 1, max: 1000 },
      { key: 'position', label: 'Slider position', quantity: 'percent', default: 0.5, min: 0, max: 1 },
    ],
  },
  bulb: {
    type: 'bulb', name: 'Bulb', width: 60, height: 60,
    ports: [
      { id: 'a', x: 0, y: 30, label: 'A' },
      { id: 'b', x: 60, y: 30, label: 'B' },
    ],
    props: [
      { key: 'ratedVoltage', label: 'Rated voltage', quantity: 'voltage', default: 2.5, min: 0.5, max: 240 },
      { key: 'ratedCurrent', label: 'Rated current', quantity: 'current', default: 0.3, min: 0.01, max: 10 },
    ],
  },
  fuse: {
    type: 'fuse', name: 'Fuse', width: 80, height: 40,
    ports: [
      { id: 'a', x: 0, y: 20, label: 'A' },
      { id: 'b', x: 80, y: 20, label: 'B' },
    ],
    props: [
      { key: 'ratedCurrent', label: 'Rated current', quantity: 'current', default: 1, min: 0.01, max: 20 },
    ],
  },
  ldr: {
    type: 'ldr', name: 'LDR (light sensor)', width: 100, height: 50,
    ports: [
      { id: 'a', x: 0, y: 25, label: 'A' },
      { id: 'b', x: 100, y: 25, label: 'B' },
    ],
    props: [
      { key: 'light', label: 'Light level', quantity: 'illuminance', default: 100, min: 0.1, max: 100000 },
    ],
  },
  thermistor: {
    type: 'thermistor', name: 'Thermistor (NTC)', width: 100, height: 40,
    ports: [
      { id: 'a', x: 0, y: 20, label: 'A' },
      { id: 'b', x: 100, y: 20, label: 'B' },
    ],
    props: [
      { key: 'temperature', label: 'Temperature', quantity: 'temperature', default: 25, min: -10, max: 150 },
    ],
  },
  resistancewire: {
    type: 'resistancewire', name: 'Resistance wire', width: 140, height: 40,
    ports: [
      { id: 'a', x: 0, y: 20, label: 'A' },
      { id: 'b', x: 140, y: 20, label: 'B' },
    ],
    props: [
      { key: 'length', label: 'Length', quantity: 'length', default: 1, min: 0.05, max: 2 },
      { key: 'diameter', label: 'Diameter', quantity: 'length', default: 0.0003, min: 0.0001, max: 0.002 },
    ],
  },
  slidewire: {
    type: 'slidewire', name: 'Wire on a metre rule, with sliding contact', width: 200, height: 70,
    ports: [
      { id: 'a', x: 0, y: 48, label: 'A' },
      { id: 'b', x: 200, y: 48, label: 'B' },
      { id: 'j', x: 100, y: 0, label: 'J' }, // the sliding contact (jockey)
    ],
    props: [
      { key: 'length', label: 'Length of wire between A and B', quantity: 'length', default: 1, min: 0.1, max: 2 },
      { key: 'position', label: 'Sliding contact: distance from A', quantity: 'length', default: 0.5, min: 0, max: 2 },
      { key: 'diameter', label: 'Diameter of the wire', quantity: 'length', default: 0.0003, min: 0.0001, max: 0.002 },
      { key: 'resistivity', label: 'Resistivity of the wire', quantity: 'resistivity', default: 4.9e-7, min: 1e-8, max: 1e-5 },
    ],
  },
  ammeter: {
    type: 'ammeter', name: 'Ammeter', width: 90, height: 80,
    ports: [
      { id: 'pos', x: 0, y: 40, label: '+' },
      { id: 'neg', x: 90, y: 40, label: '−' },
    ],
    props: [
      { key: 'range', label: 'Range (full scale)', quantity: 'current', default: 1, min: 0.001, max: 100 },
      { key: 'internalResistance', label: 'Internal resistance', quantity: 'resistance', default: 0.1, min: 0.001, max: 100 },
    ],
  },
  voltmeter: {
    type: 'voltmeter', name: 'Voltmeter', width: 90, height: 80,
    ports: [
      { id: 'pos', x: 0, y: 40, label: '+' },
      { id: 'neg', x: 90, y: 40, label: '−' },
    ],
    props: [
      { key: 'range', label: 'Range (full scale)', quantity: 'voltage', default: 5, min: 0.01, max: 1000 },
      { key: 'internalResistance', label: 'Internal resistance', quantity: 'resistance', default: 10000, min: 100, max: 1e9 },
    ],
  },
  galvanometer: {
    type: 'galvanometer', name: 'Galvanometer', width: 90, height: 80,
    ports: [
      { id: 'pos', x: 0, y: 40, label: '+' },
      { id: 'neg', x: 90, y: 40, label: '−' },
    ],
    props: [
      { key: 'range', label: 'Range (each side of zero)', quantity: 'current', default: 1e-4, min: 1e-6, max: 0.01 },
      { key: 'internalResistance', label: 'Internal resistance', quantity: 'resistance', default: 50, min: 1, max: 10000 },
    ],
  },
};

export const CATALOG_LIST = Object.values(CATALOG);