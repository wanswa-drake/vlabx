import { describe, it, expect } from 'vitest';
import { parseHeading, headingOf } from './table';

describe('reading a table heading', () => {
  it('splits quantity and unit', () => {
    expect(parseHeading('I (A)')).toEqual({ name: 'I', unit: 'A' });
    expect(parseHeading('x(m)')).toEqual({ name: 'x', unit: 'm' });
    expect(parseHeading('1/I (A⁻¹)')).toEqual({ name: '1/I', unit: 'A⁻¹' });
    expect(parseHeading('T² (s²)')).toEqual({ name: 'T²', unit: 's²' });
    expect(parseHeading('Time, t (s)')).toEqual({ name: 'Time, t', unit: 's' });
    expect(parseHeading('V [V]')).toEqual({ name: 'V', unit: 'V' });
  });

  it('accepts a comma and a heading without a unit', () => {
    expect(parseHeading('I, A')).toEqual({ name: 'I', unit: 'A' });
    expect(parseHeading('Trial')).toEqual({ name: 'Trial', unit: '' });
    expect(parseHeading('')).toEqual({ name: '', unit: '' });
  });

  it('shows the heading as typed, or builds one from name and unit', () => {
    expect(headingOf({ name: 'I', unit: 'A', heading: 'I (A)' })).toBe('I (A)');
    expect(headingOf({ name: 'I', unit: 'A' })).toBe('I (A)');
    expect(headingOf({ name: 'Trial', unit: '' })).toBe('Trial');
  });
});