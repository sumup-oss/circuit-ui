import { isNil } from '../../../util/type-check.js';
import type { ColumnTypeOf } from '../types.js';

/**
 * Creates a column type that displays its value as it is.
 */
export function textType(): ColumnTypeOf<unknown, 'text'> {
  return {
    name: 'text',
    format: ({ value }) => (isNil(value) ? null : value.toString()),
  };
}
