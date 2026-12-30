import { describe, expect, it, vi } from 'vitest';

import type { BasicType } from '../types.js';
import { customType } from './custom.js';

type Row = { name: string };

const row: Row = { name: 'Elena' };

const cell = (value: BasicType) => ({
  data: row,
  value,
  locale: 'en-US' as const,
  uniqueId: 'row-0',
});

describe('customType', () => {
  it('should name the column type', () => {
    expect(customType({ render: vi.fn() }).name).toBe('custom');
  });

  it('should render the row data', () => {
    const render = vi.fn(({ name }: Row) => `Hi ${name}`);
    const type = customType<Row>({ render });

    expect(type.format(cell('Elena'))).toBe('Hi Elena');
    expect(render).toHaveBeenCalledWith(row);
  });

  it('should render a cell without a value', () => {
    const render = vi.fn(() => 'custom');
    const type = customType<Row>({ render });

    expect(type.format(cell(undefined))).toBe('custom');
    expect(render).toHaveBeenCalledWith(row);
  });

  it('should render nothing without a render function', () => {
    expect(
      customType({ render: vi.fn() }).format(cell('Elena')),
    ).toBeUndefined();
  });
});
