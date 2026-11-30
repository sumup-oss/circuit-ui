import { describe, expect, it, vi } from 'vitest';

import { CircuitError } from '../../../util/errors.js';
import { render, screen } from '../../../util/test-utils.js';
import type { BasicType, Option } from '../types.js';
import { multiSelectionType } from './multiSelection.js';

const uniqueId = 'row-0';

const tagOptions: Option[] = [
  { label: 'Eggs', value: 'eggs' },
  { label: 'Soy', value: 'soy' },
  { label: 'Nuts', value: 'nuts' },
];

const cell = (value: BasicType) => ({
  data: {},
  value,
  locale: 'en-US' as const,
  uniqueId,
});

describe('multiSelectionType', () => {
  it('should name the column type', () => {
    expect(multiSelectionType({ options: tagOptions }).name).toBe(
      'multiSelection',
    );
  });

  it('should join matching option labels', () => {
    const type = multiSelectionType({ options: tagOptions });

    expect(type.format(cell(['eggs', 'soy']))).toBe('Eggs, Soy');
  });

  it('should return null for an empty array', () => {
    const type = multiSelectionType({ options: tagOptions });

    expect(type.format(cell([]))).toBeNull();
  });

  it('should use a custom render function when provided', () => {
    const renderOption = vi.fn((option: Option, key: string) => (
      <span key={`${key}-${option.value}`}>{option.label}</span>
    ));
    const type = multiSelectionType({
      options: tagOptions,
      render: renderOption,
    });

    render(<div>{type.format(cell(['eggs', 'soy']))}</div>);

    expect(screen.getByText('Eggs')).toBeVisible();
    expect(screen.getByText('Soy')).toBeVisible();
    expect(renderOption).toHaveBeenCalledTimes(2);
    expect(renderOption).toHaveBeenCalledWith(
      tagOptions[0],
      `${uniqueId}-${tagOptions[0].value}`,
    );
  });

  it('should map options with getOptionLabel and getOptionValue', () => {
    const getOptionLabel = vi.fn(
      (option: { code: string; name: string }) => option.name,
    );
    const getOptionValue = vi.fn(
      (option: { code: string; name: string }) => option.code,
    );
    const type = multiSelectionType({
      options: [{ name: 'foo', code: 'bar' }],
      getOptionLabel,
      getOptionValue,
    });

    render(<div>{type.format(cell(['bar']))}</div>);

    expect(screen.getByText('foo')).toBeVisible();
    expect(getOptionLabel).toHaveBeenCalledExactlyOnceWith({
      name: 'foo',
      code: 'bar',
    });
    expect(getOptionValue).toHaveBeenCalledExactlyOnceWith({
      name: 'foo',
      code: 'bar',
    });
  });

  it('should throw CircuitError for a non-string or non-number array value', () => {
    const expectedError = new CircuitError(
      'DataGrid',
      'Column type `multiSelection` requires an array of string or number values.',
    );
    const type = multiSelectionType({ options: tagOptions });

    expect(() => type.format(cell('eggs'))).toThrow(expectedError);
  });

  it('should throw CircuitError when `getOptionValue` and `getOptionLabel` are not provided', () => {
    const expectedError = new CircuitError(
      'DataGrid',
      'Column type `multiSelection` options requires both `getOptionValue` and `getOptionLabel`.',
    );
    const type = multiSelectionType(
      // @ts-expect-error
      { options: [{ name: 'foo', code: 'bar' }] },
    );

    expect(() => type.format(cell(['bar']))).toThrow(expectedError);
  });

  it('should return null for a nil value', () => {
    expect(
      multiSelectionType({ options: tagOptions }).format(cell(undefined)),
    ).toBeNull();
  });
});
