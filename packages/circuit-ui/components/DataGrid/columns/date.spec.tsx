import { describe, expect, it } from 'vitest';

import { CircuitError } from '../../../util/errors.js';
import { dateType } from './date.js';
import { render, screen } from '../../../util/test-utils.js';
import type { ReactNode } from 'react';

const cell = (value: string) => ({
  data: {},
  value,
  locale: 'en-US' as const,
  uniqueId: 'row-0',
});

function renderResult(result: ReactNode) {
  return render(<div data-testid="result">{result}</div>);
}

describe('dateType', () => {
  it('should name the column type', () => {
    expect(dateType().name).toBe('date');
  });

  it('should keep the options', () => {
    expect(dateType({ formatStyle: 'long', includeTime: true })).toMatchObject({
      formatStyle: 'long',
      includeTime: true,
    });
  });

  it('should render a Timestamp with the options', () => {
    const type = dateType({ formatStyle: 'long', includeTime: true });

    const actual = type.format(cell('2020-01-01T00:00+01:00[Europe/Berlin]'));
    renderResult(actual);
    expect(screen.getByRole('time').textContent).toBe(
      'January 1, 2020 at 12:00 AM',
    );
  });

  it('should render the date without the time by default', () => {
    const actual = dateType({ formatStyle: 'long' }).format(
      cell('2020-01-01T00:00+01:00[Europe/Berlin]'),
    );

    renderResult(actual);
    expect(screen.getByRole('time').textContent).toBe('January 1, 2020');
  });

  it('should format the date with the locale of the cell', () => {
    const actual = dateType({ formatStyle: 'long' }).format({
      ...cell('2020-01-01T00:00+01:00[Europe/Berlin]'),
      locale: 'de-DE',
    });

    renderResult(actual);
    expect(screen.getByRole('time').textContent).toBe('1. Januar 2020');
  });

  it('should throw CircuitError for a value that is not a string', () => {
    const expectedError = new CircuitError(
      'DataGrid',
      'The date provided is not a date string.',
    );

    expect(() => dateType().format(cell(42 as unknown as string))).toThrow(
      expectedError,
    );
  });

  it('should return null for a nil value', () => {
    expect(dateType().format(cell(undefined as unknown as string))).toBeNull();
  });
});
