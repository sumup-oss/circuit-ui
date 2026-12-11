import { RowActions } from '../components/DefaultComponents/RowActions/RowActions.js';
import type { ColumnTypeOf, ColumnTypeOptions } from '../types.js';

/**
 * Creates a column type that displays a menu of actions for the row.
 * Make it the last column of the grid.
 */
export function rowActionsType<P>(
  options: ColumnTypeOptions<P, 'row-actions'>,
): ColumnTypeOf<P, 'row-actions'> {
  return {
    ...options,
    name: 'row-actions',
    format: ({ data }) => (
      <RowActions
        data={data}
        actions={options.actions}
        label={options.label}
        labelDescription={options.labelDescription}
      />
    ),
  };
}
