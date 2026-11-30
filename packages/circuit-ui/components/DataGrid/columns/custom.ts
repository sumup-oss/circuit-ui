import type { ColumnTypeOf, ColumnTypeOptions } from '../types.js';

/**
 * Creates a column type that displays whatever its `render` function returns
 * for the row. The `render` function is called for every row,
 * also when the cell has no value.
 */
export function customType<P>(
  options: ColumnTypeOptions<P, 'custom'> = {},
): ColumnTypeOf<P, 'custom'> {
  return {
    ...options,
    name: 'custom',
    format: ({ data }) => options.render?.(data),
  };
}
