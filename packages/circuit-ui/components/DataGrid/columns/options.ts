import { CircuitError } from '../../../util/errors.js';
import {
  isArray,
  isObject,
  isString,
  isStringOrNumber,
} from '../../../util/type-check.js';
import type { Option } from '../types.js';

function isOption(value?: unknown): value is Option {
  return (
    isObject(value) && isStringOrNumber(value.value) && isString(value.label)
  );
}

export function isOptionArray(value?: unknown): value is Option[] {
  return isArray(value) && value.every(isOption);
}

type SelectionOptions<T> = {
  options: T[];
  getOptionLabel?: (option: T) => string;
  getOptionValue?: (option: T) => string;
};

/**
 * Returns the options of a selection column as labeled values, also when they
 * are objects that are read with `getOptionLabel` and `getOptionValue`.
 * Throws when the options can not be mapped to labeled values.
 */
export function resolveOptions<T>(
  columnType: 'singleSelection' | 'multiSelection',
  { options, getOptionLabel, getOptionValue }: SelectionOptions<T>,
): Option[] {
  if (isOptionArray(options)) {
    return options;
  }
  if (!getOptionValue || !getOptionLabel) {
    throw new CircuitError(
      'DataGrid',
      `Column type \`${columnType}\` options requires both \`getOptionValue\` and \`getOptionLabel\`.`,
    );
  }
  return options.map((option) => ({
    label: getOptionLabel(option) ?? '',
    value: getOptionValue(option) ?? '',
  }));
}
