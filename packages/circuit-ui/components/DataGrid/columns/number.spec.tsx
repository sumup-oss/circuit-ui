import { describe, expect, it } from 'vitest';

import { CircuitError } from '../../../util/errors.js';
import type { BasicType } from '../types.js';
import { numberType } from './number.js';

const cell = (value: BasicType) => ({
  data: {},
  value,
  locale: 'en-US' as const,
  uniqueId: 'row-0',
});

describe('numberType', () => {
  it('should name the column type', () => {
    expect(numberType().name).toBe('number');
  });

  it('should return an unformatted number', () => {
    expect(numberType().format(cell(32))).toBe('32');
  });

  it('should apply formattingOptions', () => {
    const type = numberType({
      formattingOptions: {
        style: 'currency',
        currency: 'EUR',
        minimumFractionDigits: 1,
      },
    });

    expect(type.format(cell('39.99'))).toBe('€39.99');
  });

  it('should throw CircuitError for a non-numeric string', () => {
    const expectedError = new CircuitError(
      'DataGrid',
      'The value provided is not a valid number.',
    );

    expect(() => numberType().format(cell('false'))).toThrow(expectedError);
  });

  it('should throw CircuitError for a non-numeric value', () => {
    const expectedError = new CircuitError(
      'DataGrid',
      'The value provided is not a number or string.',
    );

    expect(() => numberType().format(cell(false))).toThrow(expectedError);
  });

  it('should return null for a nil value', () => {
    expect(numberType().format(cell(undefined))).toBeNull();
  });
});
