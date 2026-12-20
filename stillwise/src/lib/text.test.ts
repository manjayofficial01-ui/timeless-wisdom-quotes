import { describe, expect, it } from 'vitest';
import { findDuplicates, normalizeForMatch, similarity, wrapText } from './text';

describe('quotation text utilities', () => {
  it('normalises punctuation, diacritics and case for comparison', () => {
    expect(normalizeForMatch('“Café — yes!”')).toBe('cafe yes');
    expect(normalizeForMatch('I dwell in Possibility –')).toBe('i dwell in possibility');
  });

  it('scores identical and near-identical quotations correctly', () => {
    expect(similarity('A single step begins the journey', 'A single step begins the journey')).toBe(1);
    expect(similarity('A single step begins the journey', 'A single step begins the journey.')).toBeGreaterThan(0.9);
    expect(similarity('A single step begins the journey', 'Completely different words entirely')).toBeLessThan(0.4);
  });

  it('flags punctuation and spelling variants for human review', () => {
    const matches = findDuplicates(
      'Hope is the thing with feathers!',
      [{ id: 'q1', text: 'Hope is the thing with feathers' }],
      0.8
    );
    expect(matches).toHaveLength(1);
    expect(matches[0].id).toBe('q1');
  });

  it('wraps text while preserving explicit line breaks', () => {
    const lines = wrapText('one two\nthree four', (s) => s.length * 2, 25);
    expect(lines).toEqual(['one two', 'three four']);
  });
});
