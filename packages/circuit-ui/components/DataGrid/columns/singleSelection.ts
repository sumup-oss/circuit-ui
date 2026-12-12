import { CircuitError } from '../../../util/errors.js';
import { isNil, isStringOrNumber } from '../../../util/type-check.js';
import type { ColumnTypeOf, ColumnTypeOptions } from '../types.js';
import { resolveOptions } from './options.js';

/**
 * Creates a column type that maps a string or number value to the label of
 * the matching option.
 */
export function singleSelectionType(
  options: ColumnTypeOptions<unknown, 'singleSelection'>,
): ColumnTypeOf<unknown, 'singleSelection'> {
  return {
    ...options,
    name: 'singleSelection',
    format: ({ value }) => {
      if (isNil(value)) {
        return null;
      }
      const optionsToUse = resolveOptions('singleSelection', options);

      if (!isStringOrNumber(value)) {
        throw new CircuitError(
          'DataGrid',
          'Column type `singleSelection` requires a string or number value.',
        );
      }

      const selectedItem = optionsToUse.find(
        // convert to string before comparing
        (option) => String(value) === String(option.value),
      ) ?? {
        value,
        label: String(value),
      };

      if (options.render) {
        return options.render(selectedItem);
      }

      return selectedItem.label;
    },
  };
}
