import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  act,
  axe,
  render,
  screen,
  userEvent,
} from '../../../../util/test-utils.js';

import { CircuitError } from '../../../../util/errors.js';
import { columns } from '../../fixtures.js';
import { DataGridContext } from '../../DataGridContext.js';
import {
  DataGridColumnPicker,
  type DataGridColumnPickerProps,
} from './ColumnPicker.js';

/**
 * `userEvent` turns the act() environment off while it dispatches events, then
 * turns it back on before its promise resolves. Floating UI (used by Tooltip
 * and Popover) applies its position on the next task, so that update lands
 * outside act() and React warns.
 *
 * Hold act() open across one more task so the position update is included.
 */
const user = userEvent.setup({ delay: null });

async function click(element: HTMLElement) {
  await settle(async () => {
    await user.click(element);
  });
}

async function settle(action?: () => Promise<void>) {
  await act(async () => {
    await action?.();
    await new Promise<void>((resolve) => {
      setTimeout(resolve, 0);
    });
  });
}

const [fullName, age, status, subscriptionPrice, frequentMember] = columns;

describe('DataGridColumnPicker', () => {
  const setVisibleColumnIds = vi.fn();

  afterEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
  });

  const baseProps: DataGridColumnPickerProps = {
    gridId: 'foo',
    triggerLabel: 'Toggle columns visibility',
    pickerLabel: 'Choose columns to display',
  };

  function renderColumnPicker({
    visibleColumnIds = [fullName.id, status.id],
  }: {
    visibleColumnIds?: string[];
  } = {}) {
    return render(
      <DataGridContext.Provider
        value={{
          count: 10,
          columns,
          visibleColumnIds,
          setVisibleColumnIds,
          isMobile: false,
          isLoading: false,
          searchQuery: '',
          setSearchQuery: vi.fn(),
          activeFilters: {},
          setActiveFilters: vi.fn(),
        }}
      >
        <DataGridColumnPicker {...baseProps} />
      </DataGridContext.Provider>,
    );
  }

  function getColumnCheckbox(column: (typeof columns)[number]) {
    return screen.getByRole('checkbox', { name: column.label });
  }

  async function openPicker() {
    await click(screen.getByRole('button', { name: baseProps.triggerLabel }));
  }

  it('should throw an error when rendered outside the grid', () => {
    const expectedError = new CircuitError(
      'DataGridColumnPicker',
      'The component must be rendered inside the DataGrid, as its `columnPicker` slot.',
    );

    expect(() => render(<DataGridColumnPicker {...baseProps} />)).toThrow(
      expectedError,
    );
  });

  it('should restore the columns stored for the same grid', async () => {
    sessionStorage.setItem('cui-grid-foo-visible-columns', 'full_name|age');
    renderColumnPicker();

    expect(setVisibleColumnIds).toHaveBeenCalledExactlyOnceWith([
      'full_name',
      'age',
    ]);

    await settle();
  });

  it('should not restore the columns stored for another grid', async () => {
    sessionStorage.setItem('cui-grid-bar-visible-columns', 'full_name|age');
    renderColumnPicker();

    expect(setVisibleColumnIds).not.toHaveBeenCalled();

    await settle();
  });

  it('should store the visible columns in the session storage', async () => {
    renderColumnPicker();

    await openPicker();
    await click(getColumnCheckbox(age));

    expect(sessionStorage.getItem('cui-grid-foo-visible-columns')).toBe(
      `${fullName.id}|${status.id}|${age.id}`,
    );
  });

  it('should render a collapsed trigger button', async () => {
    renderColumnPicker();

    const trigger = screen.getByRole('button', {
      name: baseProps.triggerLabel,
    });
    expect(trigger).toBeVisible();
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(
      screen.queryByRole('group', { name: baseProps.pickerLabel }),
    ).not.toBeInTheDocument();

    await settle();
  });

  it('should list every column and check the visible ones', async () => {
    renderColumnPicker();

    await openPicker();

    expect(
      screen.getByRole('group', { name: baseProps.pickerLabel }),
    ).toBeVisible();
    expect(
      screen.getByRole('button', { name: baseProps.triggerLabel }),
    ).toHaveAttribute('aria-expanded', 'true');

    expect(screen.getAllByRole('checkbox')).toHaveLength(columns.length);
    expect(getColumnCheckbox(fullName)).toBeChecked();
    expect(getColumnCheckbox(age)).not.toBeChecked();
    expect(getColumnCheckbox(status)).toBeChecked();
    expect(getColumnCheckbox(subscriptionPrice)).not.toBeChecked();
    expect(getColumnCheckbox(frequentMember)).not.toBeChecked();
  });

  it('should call onChange with the added column when a hidden column is checked', async () => {
    renderColumnPicker();

    await openPicker();
    await click(getColumnCheckbox(age));

    expect(setVisibleColumnIds).toHaveBeenCalledTimes(1);
    expect(setVisibleColumnIds).toHaveBeenCalledWith([
      fullName.id,
      status.id,
      age.id,
    ]);
  });

  it('should call onChange without the column when a visible column is unchecked', async () => {
    renderColumnPicker();

    await openPicker();
    await click(getColumnCheckbox(fullName));

    expect(setVisibleColumnIds).toHaveBeenCalledTimes(1);
    expect(setVisibleColumnIds).toHaveBeenCalledWith([status.id]);
  });

  it('should append a newly shown column after the current visible columns', async () => {
    renderColumnPicker({
      visibleColumnIds: [status.id, fullName.id],
    });

    await openPicker();
    await click(getColumnCheckbox(age));

    expect(setVisibleColumnIds).toHaveBeenCalledWith([
      status.id,
      fullName.id,
      age.id,
    ]);
  });

  it('should disable the only remaining visible column', async () => {
    renderColumnPicker({
      visibleColumnIds: [age.id],
    });

    await openPicker();

    expect(getColumnCheckbox(age)).toBeDisabled();
    expect(getColumnCheckbox(fullName)).toBeEnabled();
    expect(getColumnCheckbox(status)).toBeEnabled();
    expect(getColumnCheckbox(subscriptionPrice)).toBeEnabled();
    expect(getColumnCheckbox(frequentMember)).toBeEnabled();

    await click(getColumnCheckbox(fullName));

    expect(setVisibleColumnIds).toHaveBeenCalledWith([age.id, fullName.id]);
  });

  it('should keep every column enabled when more than one column is visible', async () => {
    renderColumnPicker({
      visibleColumnIds: [fullName.id, age.id],
    });

    await openPicker();

    expect(getColumnCheckbox(fullName)).toBeEnabled();
    expect(getColumnCheckbox(age)).toBeEnabled();
    expect(getColumnCheckbox(status)).toBeEnabled();
    expect(getColumnCheckbox(subscriptionPrice)).toBeEnabled();
    expect(getColumnCheckbox(frequentMember)).toBeEnabled();
  });

  it('should meet accessibility guidelines', async () => {
    const { container } = renderColumnPicker();

    await act(async () => {
      const actual = await axe(container);
      expect(actual).toHaveNoViolations();
    });

    await settle();
  });

  it('should meet accessibility guidelines when open', async () => {
    const { container } = renderColumnPicker();

    await openPicker();

    await act(async () => {
      const actual = await axe(container);
      expect(actual).toHaveNoViolations();
    });

    await settle();
  });
});
