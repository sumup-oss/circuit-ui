import { describe, expect, it } from 'vitest';

import { CircuitError } from '../../../util/errors.js';
import { render, screen } from '../../../util/test-utils.js';
import type { BasicType } from '../types.js';
import { booleanType } from './boolean.js';

const type = booleanType({
  accessibleLabel: (value) => (value ? 'Yes' : 'No'),
});

const cell = (value: BasicType) => ({
  data: {},
  value,
  locale: 'en-US' as const,
  uniqueId: 'row-0',
});

describe('booleanType', () => {
  it('should name the column type', () => {
    expect(type.name).toBe('boolean');
  });

  it.each([
    { value: true, label: 'Yes' },
    { value: false, label: 'No' },
    { value: 'true', label: 'Yes' },
    { value: 'false', label: 'No' },
  ])('should format $value with an icon and label', ({ value, label }) => {
    render(<div>{type.format(cell(value))}</div>);

    expect(screen.getByLabelText(label)).toBeVisible();
  });

  it('should throw CircuitError for an invalid value', () => {
    const expectedError = new CircuitError(
      'DataGrid',
      'Column type `boolean` must either be boolean or "true"/"false" strings.',
    );

    expect(() => type.format(cell('truthy'))).toThrow(expectedError);
  });

  it('should return null for a nil value', () => {
    expect(type.format(cell(undefined))).toBeNull();
  });
});
