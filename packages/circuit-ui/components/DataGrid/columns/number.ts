import { formatNumber } from '@sumup-oss/intl';

import { CircuitError } from '../../../util/errors.js';
import { isNil, isStringOrNumber } from '../../../util/type-check.js';
import type { ColumnTypeOf, ColumnTypeOptions } from '../types.js';

/**
 * Creates a column type that displays a number or a numeric string.
 */
export function numberType(
  options: ColumnTypeOptions<unknown, 'number'> = {},
): ColumnTypeOf<unknown, 'number'> {
  return {
    ...options,
    name: 'number',
    format: ({ value, locale }) => {
      if (isNil(value)) {
        return null;
      }
      if (!isStringOrNumber(value)) {
        throw new CircuitError(
          'DataGrid',
          'The value provided is not a number or string.',
        );
      }

      if (Number.isNaN(Number(value))) {
        throw new CircuitError(
          'DataGrid',
          'The value provided is not a valid number.',
        );
      }

      if ('formattingOptions' in options) {
        return formatNumber(Number(value), locale, options.formattingOptions);
      }

      return String(value);
    },
  };
}
