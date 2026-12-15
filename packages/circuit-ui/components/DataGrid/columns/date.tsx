import { CircuitError } from '../../../util/errors.js';
import { isNil, isString } from '../../../util/type-check.js';
import type { ColumnTypeOf, ColumnTypeOptions } from '../types.js';
import { Timestamp } from '../../Timestamp/index.js';

/**
 * Creates a column type that displays an absolute date. The value is a
 * zoned date-time string, such as `2020-01-01T00:00+01:00[Europe/Berlin]`.
 */
export function dateType(
  options: ColumnTypeOptions<unknown, 'date'> = {},
): ColumnTypeOf<unknown, 'date'> {
  return {
    ...options,
    name: 'date',
    format: ({ value, locale }) => {
      if (isNil(value)) {
        return null;
      }
      if (isString(value)) {
        return (
          <Timestamp datetime={value} formattingLocale={locale} {...options} />
        );
      }
      throw new CircuitError(
        'DataGrid',
        'The date provided is not a date string.',
      );
    },
  };
}
