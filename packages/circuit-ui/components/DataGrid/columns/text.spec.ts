import { describe, expect, it } from 'vitest';

import type { BasicType } from '../types.js';
import { textType } from './text.js';

const cell = (value: BasicType) => ({
  data: {},
  value,
  locale: 'en-US' as const,
  uniqueId: 'row-0',
});

describe('textType', () => {
  it('should name the column type', () => {
    expect(textType().name).toBe('text');
  });

  it('should return the raw text', () => {
    expect(textType().format(cell('Hello'))).toBe('Hello');
  });

  it('should return null for a nil value', () => {
    expect(textType().format(cell(undefined))).toBeNull();
  });
});
