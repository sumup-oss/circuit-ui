import { describe, expect, it, vi } from 'vitest';

import { CircuitError } from '../../../util/errors.js';
import { render, screen } from '../../../util/test-utils.js';
import type { BasicType, Option } from '../types.js';
import { singleSelectionType } from './singleSelection.js';

const statusOptions: Option[] = [
  { label: 'Active', value: 'active' },
  { label: 'Inactive', value: 'inactive' },
];

const cell = (value: BasicType) => ({
  data: {},
  value,
  locale: 'en-US' as const,
  uniqueId: 'row-0',
});

describe('singleSelectionType', () => {
  it('should name the column type', () => {
    expect(singleSelectionType({ options: statusOptions }).name).toBe(
      'singleSelection',
    );
  });

  it('should keep the options', () => {
    const type = singleSelectionType({ options: statusOptions });

    expect(type.options).toBe(statusOptions);
  });

  it('should return the matching option label', () => {
    const type = singleSelectionType({ options: statusOptions });

    expect(type.format(cell('active'))).toBe('Active');
  });

  it('should fall back to the raw value when no option matches', () => {
    const type = singleSelectionType({ options: statusOptions });

    expect(type.format(cell('unknown'))).toBe('unknown');
  });

  it('should use a custom render function when provided', () => {
    const renderOption = vi.fn((option: Option) => `rendered:${option.label}`);
    const type = singleSelectionType({
      options: statusOptions,
      render: renderOption,
    });

    expect(type.format(cell('active'))).toBe('rendered:Active');
    expect(renderOption).toHaveBeenCalledWith(statusOptions[0]);
  });

  it('should map options with getOptionLabel and getOptionValue', () => {
    const getOptionLabel = vi.fn(
      (option: { code: string; name: string }) => option.name,
    );
    const getOptionValue = vi.fn(
      (option: { code: string; name: string }) => option.code,
    );
    const type = singleSelectionType({
      options: [{ name: 'foo', code: 'bar' }],
      getOptionLabel,
      getOptionValue,
    });

    render(<div>{type.format(cell('bar'))}</div>);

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

  it('should throw CircuitError for a non-string or non-number value', () => {
    const expectedError = new CircuitError(
      'DataGrid',
      'Column type `singleSelection` requires a string or number value.',
    );
    const type = singleSelectionType({ options: statusOptions });

    expect(() => type.format(cell(false))).toThrow(expectedError);
  });

  it('should throw CircuitError when `getOptionValue` and `getOptionLabel` are not provided', () => {
    const expectedError = new CircuitError(
      'DataGrid',
      'Column type `singleSelection` options requires both `getOptionValue` and `getOptionLabel`.',
    );
    const type = singleSelectionType(
      // @ts-expect-error
      { options: [{ name: 'foo', code: 'bar' }] },
    );

    expect(() => type.format(cell('bar'))).toThrow(expectedError);
  });

  it('should return null for a nil value', () => {
    expect(
      singleSelectionType({ options: statusOptions }).format(cell(undefined)),
    ).toBeNull();
  });
});
