import { Checkmark, Close } from '@sumup-oss/icons';

import { CircuitError } from '../../../util/errors.js';
import { isNil } from '../../../util/type-check.js';
import type { ColumnTypeOf, ColumnTypeOptions } from '../types.js';

/**
 * Creates a column type that displays a checkmark icon for `true` values
 * and a close icon for `false` values.
 */
export function booleanType(
  options: ColumnTypeOptions<unknown, 'boolean'>,
): ColumnTypeOf<unknown, 'boolean'> {
  return {
    ...options,
    name: 'boolean',
    format: ({ value }) => {
      if (isNil(value)) {
        return null;
      }
      if (
        typeof value !== 'boolean' &&
        !(value === 'true' || value === 'false')
      ) {
        throw new CircuitError(
          'DataGrid',
          'Column type `boolean` must either be boolean or "true"/"false" strings.',
        );
      }
      const actualValue = typeof value === 'boolean' ? value : value === 'true';
      const { accessibleLabel } = options;
      return actualValue ? (
        <Checkmark
          color="var(--cui-fg-success)"
          size="16"
          role="img"
          aria-label={accessibleLabel(actualValue)}
        />
      ) : (
        <Close
          color="var(--cui-fg-danger)"
          size="16"
          role="img"
          aria-label={accessibleLabel(actualValue)}
        />
      );
    },
  };
}
