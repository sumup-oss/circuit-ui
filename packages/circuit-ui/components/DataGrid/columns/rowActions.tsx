import type { ClickEvent } from '../../../types/events.js';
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
    format: ({ data }) => {
      const { actions: rowActions, label, labelDescription } = options;
      const actions =
        rowActions instanceof Function ? rowActions(data) : rowActions;
      const accessibleActions = actions.map((action) => {
        const { 'aria-description': description, onClick, ...other } = action;
        const customOnClick = (event: ClickEvent) => onClick?.(event, data);
        return {
          ...other,
          onClick: customOnClick,
          'aria-description': description(data),
        };
      });
      return (
        <RowActions
          actions={accessibleActions}
          label={label}
          labelDescription={labelDescription(data)}
        />
      );
    },
  };
}
