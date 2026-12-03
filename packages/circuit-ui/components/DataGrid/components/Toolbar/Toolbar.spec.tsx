import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  act,
  axe,
  fireEvent,
  render,
  screen,
  userEvent,
  waitFor,
} from '../../../../util/test-utils.js';

import { columns, columnsWithFilters, type Member } from '../../fixtures.js';
import { Toolbar, type ToolbarProps } from './Toolbar.js';

/**
 * `userEvent` turns the act() environment off while it dispatches events, then
 * turns it back on before its promise resolves. Floating UI (used by the column
 * picker popover) applies its position on the next task, so that update lands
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

const [fullName, age, status, subscriptionPrice] = columns;
const onVisibleColumnChange = vi.fn();

const columnPickerConfig = {
  gridId: 'foo',
  triggerLabel: 'Toggle columns visibility',
  pickerLabel: 'Choose columns to display',
};

const searchBarConfig = {
  label: 'Search',
  onSearch: vi.fn(),
  clearLabel: 'Clear search',
  debounceDelay: 300,
};

const defaultProps = {
  columns,
  visibleColumns: [fullName, status],
  onVisibleColumnChange,
  searchQuery: '',
  activeFilters: {},
} satisfies ToolbarProps<Member>;

describe('Toolbar', () => {
  const onFilter = vi.fn();
  const filtersConfig = {
    onFilter,
    applyFilterLabel: 'Apply',
    clearFilterLabel: 'Clear',
    clearAllLabel: 'Clear all',
  };
  afterEach(() => {
    vi.clearAllMocks();
  });

  function renderToolbar(props: Partial<ToolbarProps<Member>> = {}) {
    return render(<Toolbar {...defaultProps} {...props} />);
  }

  it('should render the search field, filter button, and column picker', async () => {
    renderToolbar({ searchBarConfig, columnPickerConfig });

    expect(screen.getByRole('searchbox', { name: 'Search' })).toBeVisible();
    expect(
      screen.getByRole('button', { name: columnPickerConfig.triggerLabel }),
    ).toBeVisible();

    await settle();
  });

  describe('Filters', () => {
    it('should not show any filter if no visible column has filtering option', async () => {
      renderToolbar({ columns: columns.slice(0, 3) });
      expect(screen.queryAllByRole('button').length).toBe(0);
    });
    it('should not show any filter if filters prop is not provided', async () => {
      renderToolbar({ columns: columnsWithFilters });
      expect(screen.queryAllByRole('button').length).toBe(0);
    });
    it('should render filter', async () => {
      renderToolbar({ columns: columnsWithFilters, filtersConfig });
      expect(
        screen.getByRole('button', { name: columnsWithFilters[1].label }),
      ).toBeVisible();
      expect(
        screen.getByRole('button', { name: columnsWithFilters[2].label }),
      ).toBeVisible();
      expect(
        screen.getByRole('button', { name: columnsWithFilters[3].label }),
      ).toBeVisible();
    });
    it('should call onFilter when a filter value changes', async () => {
      renderToolbar({ columns: columnsWithFilters, filtersConfig });
      await click(
        screen.getByRole('button', { name: columnsWithFilters[2].label }),
      );
      await click(screen.getByRole('checkbox', { name: 'Active' }));
      await click(screen.getByRole('button', { name: 'Apply' }));
      expect(onFilter).toHaveBeenCalledTimes(1);
      expect(onFilter).toHaveBeenCalledWith({
        [columnsWithFilters[2].id]: ['active'],
      });
      await settle();
    });
    it('should call onFilter when a filter is cleared', async () => {
      renderToolbar({
        columns: columnsWithFilters,
        filtersConfig,
        activeFilters: {
          [columnsWithFilters[2].id]: ['active'],
        },
      });
      await click(
        screen.getByRole('button', {
          name: `${columnsWithFilters[2].label} (1)`,
        }),
      );
      await click(screen.getByRole('button', { name: 'Clear' }));
      expect(onFilter).toHaveBeenCalledTimes(1);
      expect(onFilter).toHaveBeenCalledWith({});

      await settle();
    });
    it("should call onFilter when 'Clear all' button is clicked", async () => {
      renderToolbar({
        columns: columnsWithFilters,
        filtersConfig,
        activeFilters: {
          [columnsWithFilters[2].id]: ['active'],
        },
      });
      await click(
        screen.getByRole('button', {
          name: `${columnsWithFilters[2].label} (1)`,
        }),
      );

      await click(screen.getByRole('button', { name: 'Clear all' }));
      expect(onFilter).toHaveBeenCalledExactlyOnceWith({});
      await settle();
    });
    describe('With search', () => {
      const searchQuery = 'foo';
      it('should call onFilter with current search term when a filter value changes', async () => {
        renderToolbar({
          columns: columnsWithFilters,
          filtersConfig,
          searchQuery,
          searchBarConfig,
        });
        await click(
          screen.getByRole('button', { name: columnsWithFilters[2].label }),
        );
        await click(screen.getByRole('checkbox', { name: 'Active' }));
        await click(screen.getByRole('button', { name: 'Apply' }));
        expect(onFilter).toHaveBeenCalledTimes(1);
        expect(onFilter).toHaveBeenCalledWith(
          {
            [columnsWithFilters[2].id]: ['active'],
          },
          searchQuery,
        );
        await settle();
      });
      it('should call onFilter with current search term when a filter is cleared', async () => {
        renderToolbar({
          columns: columnsWithFilters,
          filtersConfig,
          activeFilters: {
            [columnsWithFilters[2].id]: ['active'],
          },
          searchQuery,
          searchBarConfig,
        });
        await click(
          screen.getByRole('button', {
            name: `${columnsWithFilters[2].label} (1)`,
          }),
        );
        await click(screen.getByRole('button', { name: 'Clear' }));
        expect(onFilter).toHaveBeenCalledTimes(1);
        expect(onFilter).toHaveBeenCalledWith({}, searchQuery);

        await settle();
      });
      it("should call onFilter with current search term when 'Clear all' button is clicked", async () => {
        renderToolbar({
          columns: columnsWithFilters,
          filtersConfig,
          activeFilters: {
            [columnsWithFilters[2].id]: ['active'],
          },
          searchQuery,
          searchBarConfig,
        });
        await click(
          screen.getByRole('button', {
            name: `${columnsWithFilters[2].label} (1)`,
          }),
        );

        await click(screen.getByRole('button', { name: 'Clear all' }));
        expect(onFilter).toHaveBeenCalledExactlyOnceWith({}, searchQuery);
        await settle();
      });
    });
    describe('On mobile', () => {
      it('should render with active filters', async () => {
        renderToolbar({
          columns: columnsWithFilters,
          isMobile: true,
          filtersConfig,
          activeFilters: {
            [columnsWithFilters[2].id]: ['active'],
          },
        });
        expect(
          screen.getByRole('button', { name: 'Filters' }),
        ).toHaveAccessibleDescription('1 Filters');
        await settle();
      });
      it('should render filters in a modal on mobile', async () => {
        renderToolbar({
          columns: columnsWithFilters,
          isMobile: true,
          filtersConfig,
        });
        expect(
          screen.queryByRole('button', { name: columnsWithFilters[2].label }),
        ).not.toBeInTheDocument();
        const filtersTrigger = screen.getByRole('button', { name: 'Filters' });
        expect(filtersTrigger).toBeVisible();
        await click(filtersTrigger);
        expect(screen.getByRole('dialog', { name: 'Filters' })).toBeVisible();
        screen.getByRole('group', { name: age.label });
        screen.getByRole('group', { name: status.label });
        screen.getByRole('group', { name: subscriptionPrice.label });
        await settle();
      });
      it('should apply a filter, call onFilter and close the modal', async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true });
        renderToolbar({
          columns: columnsWithFilters,
          isMobile: true,
          filtersConfig,
          searchQuery: 'foo',
          searchBarConfig,
        });
        expect(
          screen.queryByRole('button', { name: columnsWithFilters[2].label }),
        ).not.toBeInTheDocument();
        const filtersTrigger = screen.getByRole('button', { name: 'Filters' });
        expect(filtersTrigger).toBeVisible();
        await click(filtersTrigger);
        expect(screen.getByRole('dialog', { name: 'Filters' })).toBeVisible();
        await click(screen.getByRole('checkbox', { name: 'Active' }));
        await click(screen.getByRole('button', { name: 'Apply' }));
        expect(onFilter).toHaveBeenCalledExactlyOnceWith(
          {
            status: ['active'],
          },
          'foo',
        );
        vi.runAllTimers();
        expect(
          screen.queryByRole('dialog', { name: 'Filters' }),
        ).not.toBeInTheDocument();
        vi.useRealTimers();
        await settle();
      });
    });
  });

  describe('Search', () => {
    it('should not show the search bar when search config is missing', () => {
      renderToolbar();
      expect(
        screen.queryByRole('searchbox', { name: 'Search' }),
      ).not.toBeInTheDocument();
    });

    describe('debouncing', () => {
      async function renderToolbarWithTimers(
        props: Partial<ToolbarProps<Member>> = {},
      ) {
        vi.useFakeTimers();
        const view = renderToolbar(props);
        // Icon button tooltips position themselves on the next task. Flush that
        // update before changing the search value.
        await act(async () => {
          await vi.runAllTimersAsync();
        });
        return view;
      }

      function changeSearch(value: string) {
        fireEvent.change(screen.getByRole('searchbox', { name: 'Search' }), {
          target: { value },
        });
      }

      afterEach(() => {
        vi.useRealTimers();
      });

      it('should call onSearch with the query after the debounce delay', async () => {
        await renderToolbarWithTimers({ searchBarConfig });

        changeSearch('ja');

        expect(searchBarConfig.onSearch).not.toHaveBeenCalled();

        act(() => {
          vi.advanceTimersByTime(299);
        });
        expect(searchBarConfig.onSearch).not.toHaveBeenCalled();

        act(() => {
          vi.advanceTimersByTime(1);
        });
        expect(searchBarConfig.onSearch).toHaveBeenCalledExactlyOnceWith('ja');
      });

      it('should call onSearch immediately when no debounce delay is set', async () => {
        await renderToolbarWithTimers({
          searchBarConfig: { ...searchBarConfig, debounceDelay: undefined },
        });

        changeSearch('ja');
        act(() => {
          vi.advanceTimersByTime(0);
        });

        expect(searchBarConfig.onSearch).toHaveBeenCalledExactlyOnceWith('ja');
      });

      it('should update the input value immediately', async () => {
        await renderToolbarWithTimers({ searchBarConfig });

        changeSearch('ja');

        expect(screen.getByRole('searchbox', { name: 'Search' })).toHaveValue(
          'ja',
        );
      });

      it('should call onSearch once with the latest query', async () => {
        await renderToolbarWithTimers({ searchBarConfig });

        changeSearch('j');
        act(() => {
          vi.advanceTimersByTime(200);
        });

        changeSearch('jane');
        act(() => {
          vi.advanceTimersByTime(300);
        });

        expect(searchBarConfig.onSearch).toHaveBeenCalledExactlyOnceWith(
          'jane',
        );
      });

      it('should cancel a pending search when unmounting', async () => {
        const { unmount } = await renderToolbarWithTimers({ searchBarConfig });

        changeSearch('pending');
        unmount();
        act(() => {
          vi.advanceTimersByTime(300);
        });

        expect(searchBarConfig.onSearch).not.toHaveBeenCalled();
      });

      it('should clear the search immediately and cancel a pending search', async () => {
        await renderToolbarWithTimers({
          searchBarConfig,
          searchQuery: 'foo',
        });

        changeSearch('pending');
        fireEvent.click(
          screen.getByRole('button', { name: searchBarConfig.clearLabel }),
        );

        expect(searchBarConfig.onSearch).toHaveBeenCalledExactlyOnceWith('');

        act(() => {
          vi.advanceTimersByTime(300);
        });

        expect(searchBarConfig.onSearch).toHaveBeenCalledTimes(1);
        expect(screen.getByRole('searchbox', { name: 'Search' })).toHaveValue(
          '',
        );
      });
    });

    it('should not call onFilter when the search changes', async () => {
      renderToolbar({
        searchBarConfig: { ...searchBarConfig, debounceDelay: 0 },
        columns: columnsWithFilters,
        filtersConfig,
        activeFilters: { age: { min: 18 } },
      });

      await userEvent.type(
        screen.getByRole('searchbox', { name: 'Search' }),
        'j',
      );

      await waitFor(() =>
        expect(searchBarConfig.onSearch).toHaveBeenCalledExactlyOnceWith('j'),
      );
      expect(filtersConfig.onFilter).not.toHaveBeenCalled();
    });

    it('should clearSearch', async () => {
      renderToolbar({
        searchBarConfig: { ...searchBarConfig, clearLabel: 'Clear' },
        searchQuery: 'foo',
      });

      await click(screen.getByRole('button', { name: 'Clear' }));
      expect(searchBarConfig.onSearch).toHaveBeenCalledExactlyOnceWith('');
      await settle();
    });
  });

  describe('Visible Columns', () => {
    it('should not show the column picker when config is missing', () => {
      renderToolbar();
      expect(
        screen.queryByRole('button', { name: columnPickerConfig.triggerLabel }),
      ).not.toBeInTheDocument();
    });
    it('should not show the column picker in responsive view', () => {
      renderToolbar({ columnPickerConfig, isMobile: true });
      expect(
        screen.queryByRole('button', { name: columnPickerConfig.triggerLabel }),
      ).not.toBeInTheDocument();
    });
    it('should forward visible column changes from the column picker', async () => {
      renderToolbar({ columnPickerConfig });

      await click(
        screen.getByRole('button', { name: columnPickerConfig.triggerLabel }),
      );
      await click(screen.getByRole('checkbox', { name: age.label }));

      expect(onVisibleColumnChange).toHaveBeenCalledExactlyOnceWith([
        fullName.id,
        status.id,
        age.id,
      ]);
    });
  });

  describe('Sorting', () => {
    const onSort = vi.fn();
    const sortConfig = {
      onSort,
      title: 'Sort by',
      parametersLabel: 'Parameters',
      orderLabel: 'Order',
      sortLabels: { ascending: 'Ascending', descending: 'Descending' },
      applyLabel: 'Apply',
      clearLabel: 'Clear',
    };
    const sortableColumns = columns.map((column) => ({
      ...column,
      sortable: column.id === 'age',
    }));

    it('should not render the sort button on desktop', () => {
      renderToolbar({ columns: sortableColumns, sortConfig });

      expect(
        screen.queryByRole('button', { name: 'Sort by' }),
      ).not.toBeInTheDocument();
    });

    it('should open the sort sheet from the sort button on mobile', async () => {
      renderToolbar({ columns: sortableColumns, sortConfig, isMobile: true });

      await click(screen.getByRole('button', { name: 'Sort by' }));

      expect(screen.getByRole('dialog', { name: 'Sort by' })).toBeVisible();
      expect(screen.getByRole('radio', { name: age.label })).toBeVisible();
      await settle();
    });

    it('should call onSort and close the sheet when applying', async () => {
      renderToolbar({ columns: sortableColumns, sortConfig, isMobile: true });

      await click(screen.getByRole('button', { name: 'Sort by' }));
      await click(screen.getByRole('radio', { name: age.label }));
      await click(screen.getByRole('radio', { name: 'Descending' }));
      await click(screen.getByRole('button', { name: 'Apply' }));

      expect(onSort).toHaveBeenCalledExactlyOnceWith({
        columnId: age.id,
        direction: 'descending',
      });
      await settle();
    });
  });

  it('should meet accessibility guidelines', async () => {
    const { container } = renderToolbar();

    await act(async () => {
      const actual = await axe(container);
      expect(actual).toHaveNoViolations();
    });

    await settle();
  });
});
