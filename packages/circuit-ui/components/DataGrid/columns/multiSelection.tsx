import { CircuitError } from '../../../util/errors.js';
import {
  isNil,
  isNumberArray,
  isStringArray,
} from '../../../util/type-check.js';
import styles from '../DataGrid.module.css';
import type { ColumnTypeOf, ColumnTypeOptions } from '../types.js';
import { resolveOptions } from './options.js';

/**
 * Creates a column type that maps an array of string or number values to the
 * labels of the matching options.
 */
export function multiSelectionType(
  options: ColumnTypeOptions<unknown, 'multiSelection'>,
): ColumnTypeOf<unknown, 'multiSelection'> {
  return {
    ...options,
    name: 'multiSelection',
    format: ({ value, uniqueId }) => {
      if (isNil(value)) {
        return null;
      }
      const optionsToUse = resolveOptions('multiSelection', options);

      if (!isStringArray(value) && !isNumberArray(value)) {
        throw new CircuitError(
          'DataGrid',
          'Column type `multiSelection` requires an array of string or number values.',
        );
      }

      if (value.length === 0) {
        return null;
      }

      const stringValues = value.map((option) => String(option));

      const valuesToDisplay = optionsToUse
        // convert to string before comparing
        .filter((option) => stringValues.includes(String(option.value)));

      const { render } = options;

      return render ? (
        <div className={styles['list-cell-wrapper']}>
          {valuesToDisplay.map((item) =>
            render(item, `${uniqueId}-${item.value}`),
          )}
        </div>
      ) : (
        valuesToDisplay.map((option) => option.label).join(', ')
      );
    },
  };
}
