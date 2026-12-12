import { Delete } from '@sumup-oss/icons';
import { describe, expect, it, vi } from 'vitest';

import { render, screen, userEvent } from '../../../util/test-utils.js';
import { type Member, members } from '../fixtures.js';
import { rowActionsType } from './rowActions.js';

const member = members[0];

const cell = {
  data: member,
  value: undefined,
  locale: 'en-US' as const,
  uniqueId: 'row-0',
};

describe('rowActionsType', () => {
  it('should name the column type', () => {
    expect(
      rowActionsType<Member>({
        actions: [],
        label: 'More actions',
        labelDescription: () => '',
      }).name,
    ).toBe('row-actions');
  });

  it('should render RowActions with a resolved label', async () => {
    const onClick = vi.fn();
    const type = rowActionsType<Member>({
      label: 'More actions',
      labelDescription: (value) =>
        `More actions for ${value.firstName} ${value.lastName}`,
      actions: [
        {
          children: 'Delete',
          icon: Delete,
          onClick,
          'aria-description': (value) => `Delete ${value.firstName}`,
        },
      ],
    });

    render(<div>{type.format(cell)}</div>);

    const menuTrigger = screen.getByRole('button', { name: 'More actions' });

    expect(menuTrigger).toBeVisible();
    expect(menuTrigger).toHaveAccessibleDescription(
      'More actions for Elena Martínez',
    );

    await userEvent.click(menuTrigger);
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(onClick).toHaveBeenCalledWith(expect.any(Object), member);
  });

  it('should render nothing when actions is empty', () => {
    const type = rowActionsType<Member>({
      label: 'More actions',
      labelDescription: () => 'More actions',
      actions: [],
    });

    const { container } = render(<div>{type.format(cell)}</div>);

    expect(container.firstChild).toBeEmptyDOMElement();
  });
});
