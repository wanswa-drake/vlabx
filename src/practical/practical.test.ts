import { describe, it, expect } from 'vitest';
import { ITEMS, randomSecret } from './items';
import { emptyReport, type Report } from './report';
import { checkMethod, checkPlan, checkWriteUp, firstNumber } from './reportCheck';
import { checkAnswer, parseNumber } from './answerCheck';
import { bulbFilamentTruth } from './truth';

const bulb = ITEMS.find((i) => i.id === 'bulb-filament')!;
const wire = ITEMS.find((i) => i.id === 'wire-resistivity')!;

// The guide's own model response for the bulb filament practical, written as a student would
const goodBulb: Report = {
  aim: 'An experiment to determine the resistance of the filament of the torch bulb.',
  independent: 'Length, x',
  dependent: 'Current I and voltage V',
  controlled: 'Temperature of the bulb filament',
  hypothesis: 'The resistance of the bulb filament is 1 Ω',
  apparatusList:
    '2 dry cells, 1 ammeter (0-1 A), 1 voltmeter (0-3 V), 1 torch bulb, constantan wire SWG 28, ' +
    'connecting wires, 1 switch, 1 metre rule, 2 pieces of Sellotape, 2 crocodile clips and a double cell holder.',
  procedure: bulb.model.procedure.map((p, i) => `(${String.fromCharCode(97 + i)}) ${p}`).join(' '),
  working: 'S = (12.6 − 5.7) / (10.1 − 1.1) = 0.77 Ω, so r = S = 0.77 Ω',
  value: '0.77',
  unit: 'Ω',
  errors: 'Error in the current measurement from the ammeter. Poor contact at the sliding contact.',
  precautions: 'Open the switch after each reading so the filament does not heat up. Check the meters for zero error.',
  verdict: 'disqualified',
  conclusion: 'The value of the slope from the graph is 0.77 Ω, which is different from 1 Ω, so the hypothesis is disqualified.',
};

describe('marking the report in the order of the guide', () => {
  it('gives full marks for a good report', () => {
    expect(checkPlan(bulb, goodBulb).score).toBe(5);
    expect(checkMethod(bulb, goodBulb).score).toBe(5);
    expect(checkWriteUp(bulb, goodBulb).score).toBe(8);
  });

  it('gives nothing for an empty report', () => {
    expect(checkPlan(bulb, emptyReport).score).toBe(0);
    expect(checkMethod(bulb, emptyReport).score).toBe(0);
    expect(checkWriteUp(bulb, emptyReport).score).toBe(0);
  });

  it('asks for a proper aim and a hypothesis', () => {
    const r = checkPlan(bulb, { ...goodBulb, aim: 'Bulbs', hypothesis: '' });
    expect(r.items.find((i) => i.label === 'Aim')!.marks).toBe(0);
    expect(r.items.find((i) => i.label === 'Hypothesis')!.marks).toBe(0);
  });

  it('notices items missing from the list of apparatus', () => {
    const r = checkMethod(bulb, { ...goodBulb, apparatusList: '1 ammeter and 1 voltmeter' });
    const item = r.items.find((i) => i.label === 'List of apparatus and materials')!;
    expect(item.marks).toBe(0);
    expect(item.note).toContain('torch bulb');
  });

  it('wants the procedure to cover the stages', () => {
    const r = checkMethod(bulb, { ...goodBulb, procedure: 'Connect the circuit and read the meters.' });
    const p = r.items.find((i) => i.label === 'Procedure and set-up')!;
    expect(p.marks).toBeLessThan(3);
    expect(p.note).toContain('repeating');
  });

  it('checks that the verdict agrees with the student’s own hypothesis and answer', () => {
    const wrong = checkWriteUp(bulb, { ...goodBulb, verdict: 'qualified' });
    expect(wrong.items.find((i) => i.label === 'Conclusion agrees with your results')!.marks).toBe(0);
    const right = checkWriteUp(bulb, {
      ...goodBulb, hypothesis: 'The resistance is 0.8 Ω', verdict: 'qualified',
    });
    expect(right.items.find((i) => i.label === 'Conclusion agrees with your results')!.marks).toBe(1);
  });

  it('wants working shown and two errors and two precautions', () => {
    const r = checkWriteUp(bulb, { ...goodBulb, working: '0.77', errors: 'poor contact', precautions: '' });
    expect(r.items.find((i) => i.label === 'Calculation of the slope shown')!.marks).toBe(0);
    expect(r.items.find((i) => i.label === 'Sources of error')!.marks).toBe(1);
    expect(r.items.find((i) => i.label === 'Precautions')!.marks).toBe(0);
  });

  it('marks the resistivity practical the same way', () => {
    const good: Report = {
      aim: 'An experiment to determine the resistivity of the specimen wire.',
      independent: 'The length l of the wire',
      dependent: 'Voltage V and current I, so the resistance V/I',
      controlled: 'The diameter of the wire',
      hypothesis: 'The resistivity of the wire is 4.9 × 10⁻⁷ Ω m',
      apparatusList: '1 dry cell, 1 ammeter, 1 voltmeter, constantan wire on a metre rule, a 2 Ω resistor, 1 switch',
      procedure: wire.model.procedure.join('. '),
      working: 'S = (2.40 − 0.475) / (1.0 − 0.2) = 2.4 Ω/m, so ρ = S × 2.04 × 10⁻⁷ = 4.9 × 10⁻⁷ Ω m',
      value: '4.9e-7',
      unit: 'Ω m',
      errors: 'Poor contact at the sliding contact. Parallax error when reading the length on the metre rule.',
      precautions: 'Open the switch after each reading so the wire does not heat up. Keep the wire straight.',
      verdict: 'qualified',
      conclusion: 'The slope of the graph gave a resistivity of 4.9 × 10⁻⁷ Ω m, so the hypothesis is qualified.',
    };
    expect(checkPlan(wire, good).score).toBe(5);
    expect(checkMethod(wire, good).score).toBe(5);
    expect(checkWriteUp(wire, good).score).toBe(8);
  });
});

describe('reading numbers', () => {
  it('understands the ways students write numbers', () => {
    expect(parseNumber('0.25')).toBe(0.25);
    expect(parseNumber('4.9e-7')).toBeCloseTo(4.9e-7, 12);
    expect(parseNumber('4.9x10^-7')).toBeCloseTo(4.9e-7, 12);
    expect(parseNumber('4.9 × 10⁻⁷')).toBeCloseTo(4.9e-7, 12);
    expect(parseNumber('2,5')).toBe(2.5);
    expect(Number.isNaN(parseNumber(''))).toBe(true);
  });

  it('finds the first number in a hypothesis', () => {
    expect(firstNumber('The resistance of the bulb filament is 1 Ω')).toBe(1);
    expect(firstNumber('The resistivity is 4.9 × 10⁻⁷ Ω m')).toBeCloseTo(4.9e-7, 12);
    expect(Number.isNaN(firstNumber('It will increase'))).toBe(true);
  });
});

describe('marking the final answer against the hidden value', () => {
  it('bulb: full marks near the examiner’s value, fewer further away', () => {
    const secrets = { bulb: 0.3 };
    const t = bulbFilamentTruth(secrets);
    expect(checkAnswer(bulb.answer, secrets, String(t), 'Ω').score).toBe(3);
    expect(checkAnswer(bulb.answer, secrets, String(t * 1.15), 'Ω').score).toBe(2);
    expect(checkAnswer(bulb.answer, secrets, String(t * 1.5), 'Ω').score).toBe(1);
  });

  it('wire: accepts resistivity written in different ways', () => {
    const secrets = { wire: 4.9e-7 };
    expect(checkAnswer(wire.answer, secrets, '4.9e-7', 'Ω m').score).toBe(3);
    expect(checkAnswer(wire.answer, secrets, '4.9 × 10⁻⁷', 'ohm m').score).toBe(3);
    expect(checkAnswer(wire.answer, secrets, '4.9x10^-7', 'Ωm').score).toBe(3);
  });

  it('wants the right unit and tells the student the examiner’s value', () => {
    expect(checkAnswer(wire.answer, { wire: 4.9e-7 }, '4.9e-7', 'kg').items[1].marks).toBe(0);
    const r = checkAnswer(wire.answer, { wire: 4.9e-7 }, '', '');
    expect(r.score).toBe(0);
    expect(r.items[0].note).toContain('4.9e-7');
  });
});

describe('the hidden values', () => {
  it('are different each time but always within range and on a step', () => {
    for (const item of [bulb, wire]) {
      const spec = item.apparatus.find((a) => a.secret)!.secret!;
      const seen = new Set<number>();
      for (let i = 0; i < 200; i++) {
        const v = randomSecret(spec);
        expect(v).toBeGreaterThanOrEqual(spec.min - 1e-12);
        expect(v).toBeLessThanOrEqual(spec.max + 1e-12);
        const k = (v - spec.min) / spec.step;
        expect(Math.abs(Math.round(k) - k)).toBeLessThan(1e-6);
        seen.add(v);
      }
      expect(seen.size).toBeGreaterThan(5);
    }
  });
});