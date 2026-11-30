import { CircuitError } from '../../../util/errors.js';
import { QuickActions } from '../components/DefaultComponents/QuickActions/QuickActions.js';
import type { ColumnTypeOf, ColumnTypeOptions } from '../types.js';

/**
 * Creates a column type that displays a row of up to four icon buttons.
 */
export function quickActionsType<P>(
  options: ColumnTypeOptions<P, 'quick-actions'>,
): ColumnTypeOf<P, 'quick-actions'> {
  return {
    ...options,
    name: 'quick-actions',
    format: ({ data }) => {
      const { actions: quickActions } = options;
      const actions =
        quickActions instanceof Function ? quickActions(data) : quickActions;

      if (actions.length > 4) {
        throw new CircuitError(
          'DataGrid',
          'The number of quick actions must not surpass 4.',
        );
      }

      return <QuickActions actions={actions} value={data} />;
    },
  };
}
