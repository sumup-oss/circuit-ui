import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Add, Delete } from '@sumup-oss/icons';

import {
  act,
  axe,
  render,
  screen,
  userEvent,
} from '../../../../../util/test-utils.js';

import { RowActions } from './RowActions.js';

describe('RowActions', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  /**
   * Flushes microtasks to prevent act() warnings from floating-ui.
   *
   * @see https://floating-ui.com/docs/react-dom#testing
   */
  async function flushMicrotasks() {
    // eslint-disable-next-line testing-library/no-unnecessary-act
    await act(async () => {});
  }

  const onAddClick = vi.fn();
  const onRemoveClick = vi.fn();
  const item = { id: '123', name: 'Item 123' };

  const defaultProps = {
    data: item,
    label: 'Actions',
    labelDescription: (value: typeof item) => `Actions for item ${value.name}`,
    actions: [
      {
        onClick: onAddClick,
        children: 'Add',
        'aria-description': (value: typeof item) => `Add ${value.name}`,
        icon: Add,
      },
      {
        onClick: onRemoveClick,
        children: 'Remove',
        'aria-description': (value: typeof item) => `Remove ${value.name}`,
        icon: Delete,
        destructive: true,
      },
    ],
  };

  it('should render a trigger button with an accessible name and description', async () => {
    render(<RowActions {...defaultProps} />);
    const trigger = screen.getByRole('button', { name: defaultProps.label });
    expect(trigger).toBeVisible();
    expect(trigger).toHaveAccessibleDescription(
      defaultProps.labelDescription(item),
    );
    await flushMicrotasks();
  });

  it('should render nothing when actions is empty', () => {
    const { container } = render(<RowActions {...defaultProps} actions={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('should call action onClick with the event and row data', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<RowActions {...defaultProps} />);

    await user.click(screen.getByRole('button', { name: defaultProps.label }));
    const addButton = screen.getByRole('button', { name: 'Add' });
    expect(addButton).toHaveAccessibleDescription('Add Item 123');

    await user.click(addButton);
    expect(onAddClick).toHaveBeenCalledWith(expect.any(Object), item);
    await flushMicrotasks();
  });

  it('should support actions as a function of row data', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const actionsFn = vi.fn((value: typeof item) => [
      {
        onClick: onAddClick,
        children: `Edit ${value.id}`,
        'aria-description': (v: typeof item) => `Edit ${v.name}`,
        icon: Add,
      },
    ]);

    render(<RowActions {...defaultProps} actions={actionsFn} />);

    expect(actionsFn).toHaveBeenCalledWith(item);
    await user.click(screen.getByRole('button', { name: defaultProps.label }));
    await user.click(screen.getByRole('button', { name: 'Edit 123' }));
    expect(onAddClick).toHaveBeenCalledWith(expect.any(Object), item);
    await flushMicrotasks();
  });

  it('should meet accessibility guidelines', async () => {
    const { container } = render(<RowActions {...defaultProps} />);

    await act(async () => {
      const actual = await axe(container);
      expect(actual).toHaveNoViolations();
    });
  });
});
