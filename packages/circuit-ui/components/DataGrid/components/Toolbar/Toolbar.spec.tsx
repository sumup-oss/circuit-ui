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

import { columns } from '../../fixtures.js';
import { Toolbar, type ToolbarProps } from './Toolbar.js';
import { DataGridSearch } from './components/SearchBar/SearchBar.js';
import { DataGridFilters } from './components/Filters/Filters.js';
import {
  DataGridProvider,
  type DataGridProviderProps,
} from '../../DataGridContext.js';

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

const [, age] = columns;
const columnPickerLabel = 'Toggle columns visibility';
const columnPicker = <button type="button">{columnPickerLabel}</button>;

const searchBarConfig = {
  label: 'Search',
  onSearch: vi.fn(),
  clearLabel: 'Clear search',
  debounceDelay: 300,
};
const searchBar = <DataGridSearch {...searchBarConfig} />;
const defaultProps = {
  searchQuery: '',
} satisfies ToolbarProps;

describe('Toolbar', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  const sortableColumns = columns.map((column) => ({
    ...column,
    sortable: column.id === 'age',
  }));

  function renderToolbar(
    props: Partial<ToolbarProps> = {},
    context: Partial<DataGridProviderProps> = {},
  ) {
    return render(
      <DataGridProvider
        count={10}
        columns={sortableColumns}
        isMobile={false}
        isLoading={false}
        {...context}
      >
        <Toolbar {...defaultProps} {...props} />
      </DataGridProvider>,
    );
  }

  it('should render the search field, filter button, and column picker', async () => {
    renderToolbar({ searchBar, columnPicker });

    expect(screen.getByRole('searchbox', { name: 'Search' })).toBeVisible();
    expect(
      screen.getByRole('button', { name: columnPickerLabel }),
    ).toBeVisible();

    await settle();
  });

  describe('Filters', () => {
    const filtersLabel = 'Filters slot';
    const filters = <button type="button">{filtersLabel}</button>;

    it('should not render the filters when the slot is empty', () => {
      renderToolbar();
      expect(screen.queryAllByRole('button')).toHaveLength(0);
    });
    it('should render the filters slot', () => {
      renderToolbar({ filters });
      expect(screen.getByRole('button', { name: filtersLabel })).toBeVisible();
    });
    it('should render the filters slot on mobile', () => {
      renderToolbar({ filters, isMobile: true });
      expect(screen.getByRole('button', { name: filtersLabel })).toBeVisible();
    });
    it('should render the filters before the other tools on desktop', () => {
      renderToolbar({ filters, searchBar });
      expect(
        screen
          .getByRole('button', { name: filtersLabel })
          .compareDocumentPosition(screen.getByRole('searchbox')),
      ).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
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
        props: Partial<ToolbarProps> = {},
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
        await renderToolbarWithTimers({ searchBar });

        changeSearch('ja');

        expect(searchBarConfig.onSearch).not.toHaveBeenCalled();

        act(() => {
          vi.advanceTimersByTime(299);
        });
        expect(searchBarConfig.onSearch).not.toHaveBeenCalled();

        act(() => {
          vi.advanceTimersByTime(1);
        });
        expect(searchBarConfig.onSearch).toHaveBeenCalledExactlyOnceWith(
          'ja',
          {},
        );
      });

      it('should call onSearch immediately when no debounce delay is set', async () => {
        await renderToolbarWithTimers({
          searchBar: (
            <DataGridSearch {...searchBarConfig} debounceDelay={undefined} />
          ),
        });

        changeSearch('ja');
        act(() => {
          vi.advanceTimersByTime(0);
        });

        expect(searchBarConfig.onSearch).toHaveBeenCalledExactlyOnceWith(
          'ja',
          {},
        );
      });

      it('should update the input value immediately', async () => {
        await renderToolbarWithTimers({ searchBar });

        changeSearch('ja');

        expect(screen.getByRole('searchbox', { name: 'Search' })).toHaveValue(
          'ja',
        );
      });

      it('should call onSearch once with the latest query', async () => {
        await renderToolbarWithTimers({ searchBar });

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
          {},
        );
      });

      it('should cancel a pending search when unmounting', async () => {
        const { unmount } = await renderToolbarWithTimers({ searchBar });

        changeSearch('pending');
        unmount();
        act(() => {
          vi.advanceTimersByTime(300);
        });

        expect(searchBarConfig.onSearch).not.toHaveBeenCalled();
      });

      it('should clear the search immediately and cancel a pending search', async () => {
        await renderToolbarWithTimers({
          searchBar,
          searchQuery: 'foo',
        });

        changeSearch('pending');
        fireEvent.click(
          screen.getByRole('button', { name: searchBarConfig.clearLabel }),
        );

        expect(searchBarConfig.onSearch).toHaveBeenCalledExactlyOnceWith(
          '',
          {},
        );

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
      const onFilter = vi.fn();
      const columnsWithFilters = columns.map((column) => ({
        ...column,
        filter: column.id === 'age',
      }));
      const initialFilters = { age: { min: 18 } };

      renderToolbar(
        {
          searchBar: <DataGridSearch {...searchBarConfig} debounceDelay={0} />,
          filters: (
            <DataGridFilters
              onFilter={onFilter}
              applyFilterLabel="Apply"
              clearFilterLabel="Clear"
              clearAllLabel="Clear all"
              initialFilters={{ age: { min: 18 } }}
            />
          ),
        },
        {
          columns: columnsWithFilters,
        },
      );
      expect(onFilter).toHaveBeenCalledExactlyOnceWith(initialFilters, '');

      await userEvent.type(
        screen.getByRole('searchbox', { name: 'Search' }),
        'j',
      );

      await waitFor(() =>
        expect(searchBarConfig.onSearch).toHaveBeenCalledExactlyOnceWith(
          'j',
          {},
        ),
      );
      expect(onFilter).not.toHaveBeenCalledTimes(2);
    });

    it('should clearSearch', async () => {
      renderToolbar(
        {
          searchBar: (
            <DataGridSearch {...searchBarConfig} clearLabel={'Clear'} />
          ),
        },
        {
          initialSearchQuery: 'foo',
        },
      );

      await click(screen.getByRole('button', { name: 'Clear' }));
      expect(searchBarConfig.onSearch).toHaveBeenCalledExactlyOnceWith('', {});
      await settle();
    });
  });

  describe('Visible Columns', () => {
    it('should not show the column picker when the slot is empty', () => {
      renderToolbar();
      expect(
        screen.queryByRole('button', { name: columnPickerLabel }),
      ).not.toBeInTheDocument();
    });
    it('should not show the column picker in responsive view', () => {
      renderToolbar({ columnPicker, isMobile: true });
      expect(
        screen.queryByRole('button', { name: columnPickerLabel }),
      ).not.toBeInTheDocument();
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

    it('should not render the sort button on desktop', () => {
      renderToolbar({ sortConfig });

      expect(
        screen.queryByRole('button', { name: 'Sort by' }),
      ).not.toBeInTheDocument();
    });

    it('should open the sort sheet from the sort button on mobile', async () => {
      renderToolbar({ sortConfig, isMobile: true });

      await click(screen.getByRole('button', { name: 'Sort by' }));

      expect(screen.getByRole('dialog', { name: 'Sort by' })).toBeVisible();
      expect(screen.getByRole('radio', { name: age.label })).toBeVisible();
      await settle();
    });

    it('should call onSort and close the sheet when applying', async () => {
      renderToolbar({ sortConfig, isMobile: true });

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
