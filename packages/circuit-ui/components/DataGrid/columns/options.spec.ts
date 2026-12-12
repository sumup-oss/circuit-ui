import { describe, expect, it } from 'vitest';

import { isOptionArray } from './options.js';

describe('isOptionArray', () => {
  it.each([
    { value: [] },
    { value: [{ label: 'Active', value: 'active' }] },
    { value: [{ label: 'Active', value: 1 }] },
    {
      value: [
        { label: 'Active', value: 'active' },
        { label: 'Inactive', value: 'inactive' },
      ],
    },
  ])('should return true for $value', ({ value }) => {
    expect(isOptionArray(value)).toBe(true);
  });

  it.each([
    { value: undefined },
    { value: null },
    { value: 'active' },
    { value: 1 },
    { value: true },
    { value: {} },
    { value: { label: 'Active', value: 'active' } },
    { value: [{ label: 'Active' }] },
    { value: [{ value: 'active' }] },
    {
      value: [{ label: 'Active', value: 'active' }, { label: 'Inactive' }],
    },
  ])('should return false for $value', ({ value }) => {
    expect(isOptionArray(value)).toBe(false);
  });
});
