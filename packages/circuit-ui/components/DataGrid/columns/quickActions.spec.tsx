import { Add } from '@sumup-oss/icons';
import { describe, expect, it, vi } from 'vitest';

import { CircuitError } from '../../../util/errors.js';
import { render, screen, userEvent } from '../../../util/test-utils.js';
import { type Member, members } from '../fixtures.js';
import { quickActionsType } from './quickActions.js';

const member = members[0];

const cell = {
  data: member,
  value: undefined,
  locale: 'en-US' as const,
  uniqueId: 'row-0',
};

const getAction = (onClick = vi.fn()) => ({
  icon: Add,
  onClick,
  children: 'Add',
  'aria-description': (value: Member) => `Add ${value.firstName}`,
});

describe('quickActionsType', () => {
  it('should name the column type', () => {
    expect(quickActionsType<Member>({ actions: [] }).name).toBe(
      'quick-actions',
    );
  });

  it('should render QuickActions', async () => {
    const onClick = vi.fn();
    const type = quickActionsType<Member>({ actions: [getAction(onClick)] });

    render(<div>{type.format(cell)}</div>);

    expect(screen.getByRole('button', { name: 'Add' })).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: 'Add' }));
    expect(onClick).toHaveBeenCalledWith(expect.any(Object), member);
  });

  it('should resolve actions from a function of the row data', () => {
    const actions = vi.fn(() => [getAction()]);
    const type = quickActionsType<Member>({ actions });

    render(<div>{type.format(cell)}</div>);

    expect(actions).toHaveBeenCalledWith(member);
    expect(screen.getByRole('button', { name: 'Add' })).toBeVisible();
  });

  it('should throw an error if actions length is superior to 4', () => {
    const expectedError = new CircuitError(
      'DataGrid',
      'The number of quick actions must not surpass 4.',
    );
    const type = quickActionsType<Member>({
      actions: Array.from({ length: 5 }, () => getAction()),
    });

    expect(() => type.format(cell)).toThrow(expectedError);
  });
});
