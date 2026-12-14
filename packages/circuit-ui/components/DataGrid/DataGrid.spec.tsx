import { beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import { createRef } from 'react';

import {
  act,
  axe,
  fireEvent,
  render,
  screen,
  userEvent,
  within,
} from '../../util/test-utils.js';
import { useMedia } from '../../hooks/useMedia/index.js';

import { DataGrid, type DataGridProps } from './DataGrid.js';
import { DataGridPagination } from './components/Pagination/Pagination.js';
import { DataGridSearch } from './components/Toolbar/components/SearchBar/SearchBar.js';
import { DataGridColumnPicker } from './components/ColumnPicker/ColumnPicker.js';
import { DataGridFilters } from './components/Toolbar/components/Filters/Filters.js';
import {
  columns,
  columnsWithFilters,
  type Member,
  members,
} from './fixtures.js';
import type { MobileConfig } from './types.js';
import { getGridStorageKey } from './DataGridService.js';

declare const process: {
  env: { NODE_ENV: string };
};

vi.mock('../../hooks/useMedia/index.js');

const columnPickerConfig = {
  gridId: 'foo',
  pickerLabel: 'Choose columns to display',
  triggerLabel: 'Toggle column visibility',
};

const mobileConfig = {
  slots: {
    label: 'full_name',
    details: 'age',
    trailingLabel: 'subscriptionPrice',
  },
} satisfies MobileConfig<Member>;

const onSearch = vi.fn();

const searchConfig = {
  label: 'Search',
  clearLabel: 'Clear',
  debounceDelay: 300,
};

const searchBar = <DataGridSearch {...searchConfig} />;

const filtersConfig = {
  clearFilterLabel: 'Clear',
  applyFilterLabel: 'Apply',
  clearAllLabel: 'Clear all',
};

const noResultsConfig = {
  title: 'No results',
  description: 'No results found.',
  action: {
    children: 'Try again',
    onClick: vi.fn(),
  },
};

const noDataConfig = {
  title: 'No data',
  description: 'No data found.',
  action: {
    children: 'Try again',
    onClick: vi.fn(),
  },
};

const defaultProps = {
  columns,
  data: members.slice(0, 2),
  label: 'Members',
  formattingLocale: 'en-US',
  noDataConfig,
  onSearch,
} satisfies DataGridProps<Member>;

function changeSearch(value: string) {
  fireEvent.change(screen.getByRole('searchbox', { name: 'Search' }), {
    target: { value },
  });
}

describe('DataGrid', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (useMedia as Mock).mockReturnValue(false);
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it('should merge a custom class name with the default ones', () => {
    const className = 'foo';
    render(<DataGrid {...defaultProps} className={className} />);

    expect(screen.getByRole('grid').className).toContain(className);
  });

  it('should forward the ref to the table element', () => {
    const ref = createRef<HTMLTableElement>();
    render(<DataGrid {...defaultProps} ref={ref} />);

    expect(ref.current).toBe(screen.getByRole('grid'));
  });

  it('should render with caption', () => {
    render(<DataGrid {...defaultProps} />);

    expect(
      screen.getByRole('grid', { name: defaultProps.label }),
    ).toBeInTheDocument();
  });

  it('should render as a grid"', () => {
    render(<DataGrid {...defaultProps} role="grid" />);

    expect(screen.getByRole('grid', { name: 'Members' })).toBeVisible();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('should format values with the formatting locale', () => {
    render(
      <DataGrid
        {...defaultProps}
        data={members.slice(0, 1)}
        formattingLocale="de-DE"
      />,
    );

    expect(screen.getByText('39,99 €')).toBeVisible();
  });

  describe('States', () => {
    afterEach(() => {
      vi.useRealTimers();
    });
    it('should initially load with skeletons', () => {
      render(<DataGrid {...defaultProps} data={[]} isLoading />);
      const grid = screen.getByRole('grid', { name: 'Members' });
      expect(grid).toBeVisible();
      expect(grid).toHaveAttribute('aria-busy', 'true');
      expect(screen.getAllByRole('row').length).toBe(11);
      expect(screen.getAllByTestId('skeleton-row').length).toBe(10);
    });
    it('should initially load with the given number of skeleton rows', () => {
      render(
        <DataGrid {...defaultProps} data={[]} isLoading loadingRowCount={25} />,
      );
      expect(screen.getAllByTestId('skeleton-row').length).toBe(25);
    });
    it('should show the no data state when no data is present', () => {
      render(<DataGrid {...defaultProps} data={[]} />);
      expect(
        screen.queryByRole('grid', { name: 'Members' }),
      ).not.toBeInTheDocument();
      expect(screen.getByText(noDataConfig.title)).toBeVisible();
      expect(screen.getByText(noDataConfig.description)).toBeVisible();
      expect(
        screen.getByRole('button', { name: noDataConfig.action.children }),
      ).toBeVisible();
    });

    it('should show a custom no data screen when no data is present', () => {
      render(
        <DataGrid
          {...defaultProps}
          data={[]}
          noDataConfig={{ customScreen: <p>No data</p> }}
        />,
      );
      expect(
        screen.queryByRole('grid', { name: 'Members' }),
      ).not.toBeInTheDocument();
      expect(screen.getByText('No data')).toBeVisible();
    });

    it('should throw an error when it has search and noResultsConfig is not present', () => {
      process.env.NODE_ENV = 'development';
      expect(() =>
        render(<DataGrid {...defaultProps} searchBar={searchBar} />),
      ).toThrow(
        '[DataGrid] The `noResultsConfig` is required when using the search or filter features.',
      );
      process.env.NODE_ENV = 'test';
    });

    it('should throw an error when it has filters and noResultsConfig is not present', () => {
      process.env.NODE_ENV = 'development';
      expect(() =>
        render(
          <DataGrid
            {...defaultProps}
            filters={<DataGridFilters {...filtersConfig} />}
            columns={columnsWithFilters}
          />,
        ),
      ).toThrow(
        '[DataGrid] The `noResultsConfig` is required when using the search or filter features.',
      );
      process.env.NODE_ENV = 'test';
    });

    it('should throw an error when it has search and onSearch is not present', () => {
      process.env.NODE_ENV = 'development';
      expect(() =>
        render(
          <DataGrid
            {...defaultProps}
            onSearch={undefined}
            searchBar={searchBar}
            noResultsConfig={noResultsConfig}
          />,
        ),
      ).toThrow(
        '[DataGrid] The `onSearch` callback is required when using the search or filter features.',
      );
      process.env.NODE_ENV = 'test';
    });

    it('should throw an error when it has filters and onSearch is not present', () => {
      process.env.NODE_ENV = 'development';
      expect(() =>
        render(
          <DataGrid
            {...defaultProps}
            onSearch={undefined}
            filters={<DataGridFilters {...filtersConfig} />}
            columns={columnsWithFilters}
            noResultsConfig={noResultsConfig}
          />,
        ),
      ).toThrow(
        '[DataGrid] The `onSearch` callback is required when using the search or filter features.',
      );
      process.env.NODE_ENV = 'test';
    });

    it('should show the no results state when no results are found', async () => {
      const { rerender } = render(
        <DataGrid {...defaultProps} searchBar={searchBar} />,
      );
      changeSearch('ja');
      // wait for debounce
      act(() => {
        vi.advanceTimersByTime(300);
      });
      rerender(
        <DataGrid
          {...defaultProps}
          searchBar={searchBar}
          data={[]}
          noResultsConfig={noResultsConfig}
        />,
      );
      expect(screen.getByText(noResultsConfig.title)).toBeVisible();
      expect(screen.getByText(noResultsConfig.description)).toBeVisible();
      expect(
        screen.getByRole('button', { name: noResultsConfig.action.children }),
      ).toBeVisible();
      expect(
        screen.queryByRole('grid', { name: 'Members' }),
      ).not.toBeInTheDocument();
    });

    it('should show the no results state when initial data is empty with an initial search query', () => {
      render(
        <DataGrid
          {...defaultProps}
          data={[]}
          searchBar={
            <DataGridSearch {...searchConfig} initialSearchQuery="ja" />
          }
          noResultsConfig={noResultsConfig}
        />,
      );

      expect(screen.getByText(noResultsConfig.title)).toBeVisible();
      expect(screen.getByRole('searchbox')).toHaveValue('ja');
      expect(
        screen.queryByRole('grid', { name: 'Members' }),
      ).not.toBeInTheDocument();
    });

    it('should show a custom no results screen when no data is present', async () => {
      const { rerender } = render(
        <DataGrid
          {...defaultProps}
          searchBar={searchBar}
          noResultsConfig={{ customScreen: <p>No results</p> }}
        />,
      );
      changeSearch('ja');
      // wait for debounce
      act(() => {
        vi.advanceTimersByTime(300);
      });
      rerender(
        <DataGrid
          {...defaultProps}
          searchBar={searchBar}
          noResultsConfig={{ customScreen: <p>No results</p> }}
          data={[]}
        />,
      );
      expect(
        screen.queryByRole('grid', { name: 'Members' }),
      ).not.toBeInTheDocument();
      expect(screen.getByText('No results')).toBeVisible();
    });

    it('should keep the table mounted while hidden in empty and no-results states', () => {
      const sizedColumns = columns.map((column) =>
        column.id === 'full_name' ? { ...column, width: 240 } : column,
      );
      const ref = createRef<HTMLTableElement>();

      const { rerender } = render(
        <DataGrid
          {...defaultProps}
          ref={ref}
          columns={sizedColumns}
          data={[]}
        />,
      );

      const table = ref.current;
      expect(table).toBeInTheDocument();
      expect(table).toHaveAttribute('hidden');

      rerender(<DataGrid {...defaultProps} ref={ref} columns={sizedColumns} />);

      expect(ref.current).toBe(table);
      expect(ref.current).not.toHaveAttribute('hidden');
      expect(ref.current).toHaveStyle('--full_name-col-width: 240px');
    });

    it('should merge column width styles with custom styles and clear removed widths', () => {
      const sizedColumns = columns.map((column) =>
        column.id === 'full_name' ? { ...column, width: 240 } : column,
      );

      const { rerender } = render(
        <DataGrid
          {...defaultProps}
          columns={sizedColumns}
          style={{ marginTop: '16px' }}
        />,
      );

      const grid = screen.getByRole('grid', { name: 'Members' });
      expect(grid).toHaveStyle({
        '--full_name-col-width': '240px',
        marginTop: '16px',
      });

      rerender(
        <DataGrid
          {...defaultProps}
          columns={columns}
          style={{ marginTop: '16px' }}
        />,
      );

      expect(grid.style.getPropertyValue('--full_name-col-width')).toBe('');
      expect(grid).toHaveStyle({ marginTop: '16px' });
    });
  });

  describe('Tabular content', () => {
    it('should render a column header for each column', () => {
      render(<DataGrid {...defaultProps} />);

      expect(screen.getAllByRole('columnheader')).toHaveLength(columns.length);
      expect(
        screen.getByRole('columnheader', { name: 'Full Name' }),
      ).toBeVisible();
      expect(screen.getByRole('columnheader', { name: 'Age' })).toBeVisible();
      expect(
        screen.getByRole('columnheader', { name: 'Subscription status' }),
      ).toBeVisible();
      expect(
        screen.getByRole('columnheader', { name: 'Subscription Price' }),
      ).toBeVisible();
      expect(
        screen.getByRole('columnheader', { name: 'Frequent Member' }),
      ).toBeVisible();
    });

    it('should render a row for each data item', () => {
      render(<DataGrid {...defaultProps} />);

      // The header row is rendered inside the table body.
      expect(screen.getAllByRole('row')).toHaveLength(
        defaultProps.data.length + 1,
      );
    });

    it('should render formatted cell content', () => {
      render(<DataGrid {...defaultProps} />);

      expect(screen.getByText('Elena Martínez')).toBeVisible();
      expect(screen.getByText('30')).toBeVisible();
      expect(screen.getByText('Active')).toBeVisible();
      expect(screen.getByText('Cancelled')).toBeVisible();
      expect(screen.getByText('€39.99')).toBeVisible();
      expect(screen.getByLabelText('Yes')).toBeVisible();
      expect(screen.getByLabelText('No')).toBeVisible();
    });
  });

  describe('Toolbar', () => {
    it('should not render the Toolbar when no config is provided', () => {
      render(<DataGrid {...defaultProps} />);
      expect(screen.queryByRole('toolbar')).not.toBeInTheDocument();
    });
    describe('Column visibility', () => {
      afterEach(() => {
        sessionStorage.clear();
      });

      it('should render the Toolbar when the columnPicker slot is used', () => {
        render(
          <DataGrid
            {...defaultProps}
            columnPicker={<DataGridColumnPicker {...columnPickerConfig} />}
          />,
        );
        expect(screen.getByRole('toolbar')).toBeVisible();
      });
      it('should load visible columns stored in local storage for the same grid', () => {
        sessionStorage.setItem(
          getGridStorageKey(columnPickerConfig.gridId),
          'full_name|age',
        );
        render(
          <DataGrid
            {...defaultProps}
            columnPicker={<DataGridColumnPicker {...columnPickerConfig} />}
          />,
        );
        expect(
          screen.getByRole('columnheader', { name: 'Full Name' }),
        ).toBeVisible();
        expect(screen.getByRole('columnheader', { name: 'Age' })).toBeVisible();
        expect(
          screen.queryByRole('columnheader', { name: 'Subscription status' }),
        ).not.toBeInTheDocument();
        expect(
          screen.queryByRole('columnheader', { name: 'Subscription Price' }),
        ).not.toBeInTheDocument();
        expect(
          screen.queryByRole('columnheader', { name: 'Frequent Member' }),
        ).not.toBeInTheDocument();
      });
      it('should not load visible columns stored in local storage for another grid', () => {
        sessionStorage.setItem(
          `cui-grid-some-other-grid-visible-columns`,
          'full_name|age',
        );
        render(<DataGrid {...defaultProps} />);
        expect(
          screen.getByRole('columnheader', { name: 'Full Name' }),
        ).toBeVisible();
        expect(screen.getByRole('columnheader', { name: 'Age' })).toBeVisible();
        expect(
          screen.getByRole('columnheader', { name: 'Subscription status' }),
        ).toBeVisible();
        expect(
          screen.getByRole('columnheader', { name: 'Subscription Price' }),
        ).toBeVisible();
        expect(
          screen.getByRole('columnheader', { name: 'Frequent Member' }),
        ).toBeVisible();
      });
      it('should store visible columns in session storage', async () => {
        render(
          <DataGrid
            {...defaultProps}
            columnPicker={<DataGridColumnPicker {...columnPickerConfig} />}
          />,
        );

        await userEvent.click(
          screen.getByRole('button', { name: columnPickerConfig.triggerLabel }),
        );
        await userEvent.click(
          screen.getByRole('checkbox', { name: defaultProps.columns[2].label }),
        );

        expect(
          sessionStorage.getItem(getGridStorageKey(columnPickerConfig.gridId)),
        ).toBe('full_name|age|subscriptionPrice|frequentMember');
      });
    });
    describe('Search bar', () => {
      afterEach(() => {
        vi.useRealTimers();
      });

      it('should render the search bar when searchBarConfig is provided', () => {
        render(<DataGrid {...defaultProps} searchBar={searchBar} />);
        expect(screen.getByRole('toolbar')).toBeVisible();
      });

      it('should render with preset search query', () => {
        render(
          <DataGrid
            {...defaultProps}
            searchBar={
              <DataGridSearch {...searchConfig} initialSearchQuery="foo" />
            }
          />,
        );
        expect(screen.getByRole('toolbar')).toBeVisible();
        expect(screen.getByRole('searchbox')).toHaveValue('foo');
      });
      it('should call the onSearch when user types a query', async () => {
        render(
          <DataGrid
            {...defaultProps}
            searchBar={searchBar}
            filters={<DataGridFilters {...filtersConfig} />}
          />,
        );
        await userEvent.type(
          screen.getByRole('searchbox', { name: 'Search' }),
          'P',
        );
        // wait for debounce
        act(() => {
          vi.runAllTimers();
        });
        expect(onSearch).toHaveBeenCalledExactlyOnceWith('P', {});
      });
      it('should reset the active filters and pass them to onSearch when searching', async () => {
        render(
          <DataGrid
            {...defaultProps}
            columns={columnsWithFilters}
            searchBar={searchBar}
            filters={
              <DataGridFilters
                {...filtersConfig}
                initialFilters={{ age: { min: 18 } }}
              />
            }
            noResultsConfig={noResultsConfig}
          />,
        );
        expect(
          screen.getByRole('button', { name: 'Age (≥ 18)' }),
        ).toBeVisible();
        expect(onSearch).toHaveBeenCalledExactlyOnceWith('', {
          age: { min: 18 },
        });

        changeSearch('ja');
        act(() => {
          vi.advanceTimersByTime(300);
        });

        expect(screen.getByRole('button', { name: 'Age' })).toBeVisible();
        expect(onSearch).toHaveBeenCalledTimes(2);
        expect(onSearch).toHaveBeenLastCalledWith('ja', {});
      });
    });
    describe('Filters', () => {
      it('should not render the Toolbar when the filters slot is omitted', () => {
        render(
          <DataGrid
            {...defaultProps}
            columns={columnsWithFilters.slice(0, 2)}
          />,
        );
        expect(screen.queryByRole('toolbar')).not.toBeInTheDocument();
      });

      it('should render the Toolbar when at least one column has filtering', () => {
        render(
          <DataGrid
            {...defaultProps}
            filters={<DataGridFilters {...filtersConfig} />}
            columns={columnsWithFilters.slice(0, 2)}
          />,
        );
        expect(screen.getByRole('toolbar')).toBeVisible();
      });

      it('should render filter with initial state', () => {
        render(
          <DataGrid
            {...defaultProps}
            filters={
              <DataGridFilters
                {...filtersConfig}
                initialFilters={{ age: { min: 18 } }}
              />
            }
            columns={columnsWithFilters.slice(0, 2)}
          />,
        );
        expect(screen.getByRole('toolbar')).toBeVisible();
        expect(
          screen.getByRole('button', { name: 'Age (≥ 18)' }),
        ).toBeVisible();
      });

      it('should not render the FilterBar when no column has filtering', () => {
        render(
          <DataGrid
            {...defaultProps}
            filters={<DataGridFilters {...filtersConfig} />}
            columns={columns}
          />,
        );
        expect(screen.queryByRole('toolbar')).not.toBeInTheDocument();
      });

      it('should still render the search bar when no column has filtering', () => {
        render(
          <DataGrid
            {...defaultProps}
            filters={<DataGridFilters {...filtersConfig} />}
            searchBar={searchBar}
            columns={columns}
          />,
        );
        expect(screen.getByRole('searchbox', { name: 'Search' })).toBeVisible();
      });

      it('should render the filters in the responsive layout', () => {
        (useMedia as Mock).mockReturnValue(true);
        render(
          <DataGrid
            {...defaultProps}
            filters={<DataGridFilters {...filtersConfig} />}
            columns={columnsWithFilters.slice(0, 2)}
            mobileConfig={mobileConfig}
          />,
        );
        expect(screen.getByRole('button', { name: 'Filters' })).toBeVisible();
      });

      it('should call the onSearch with the search query when a filter is set', async () => {
        const age = columnsWithFilters[1];
        render(
          <DataGrid
            {...defaultProps}
            columns={columnsWithFilters.slice(0, 2)}
            searchBar={
              <DataGridSearch {...searchConfig} initialSearchQuery="foo" />
            }
            filters={<DataGridFilters {...filtersConfig} />}
          />,
        );
        await userEvent.click(screen.getByRole('button', { name: age.label }));
        fireEvent.change(screen.getByRole('textbox', { name: 'Older than' }), {
          target: { value: '18' },
        });
        await userEvent.click(screen.getByRole('button', { name: 'Apply' }));
        expect(onSearch).toHaveBeenLastCalledWith('foo', {
          [age.id]: { min: 18 },
        });
      });

      it('should call the onSearch when a filter is set', async () => {
        const age = columnsWithFilters[1];
        render(
          <DataGrid
            {...defaultProps}
            columns={columnsWithFilters.slice(0, 2)}
            filters={<DataGridFilters {...filtersConfig} />}
          />,
        );
        await userEvent.click(screen.getByRole('button', { name: age.label }));
        fireEvent.change(screen.getByRole('textbox', { name: 'Older than' }), {
          target: { value: '18' },
        });
        await userEvent.click(screen.getByRole('button', { name: 'Apply' }));
        expect(onSearch).toHaveBeenCalledExactlyOnceWith('', {
          [age.id]: { min: 18 },
        });
      });
    });
  });

  describe('Pagination', () => {
    const paginationConfig = {
      currentPage: 1,
      totalPages: 3,
      nextPageLabel: 'next',
      previousPageLabel: 'previous',
      onPageSizeChange: vi.fn(),
      onPageChange: vi.fn(),
      pageSizeLabel: 'Elements per page',
    };
    it('should not render the pagination when there is no data', () => {
      render(
        <DataGrid
          {...defaultProps}
          pagination={<DataGridPagination {...paginationConfig} />}
          data={[]}
        />,
      );
      expect(
        screen.queryByRole('combobox', {
          name: paginationConfig.pageSizeLabel,
        }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole('button', {
          name: paginationConfig.nextPageLabel,
        }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole('button', {
          name: paginationConfig.previousPageLabel,
        }),
      ).not.toBeInTheDocument();
    });
    it('should render the pagination when it is passed to the slot', () => {
      render(
        <DataGrid
          {...defaultProps}
          pagination={<DataGridPagination {...paginationConfig} />}
        />,
      );
      expect(
        screen.getByRole('combobox', {
          name: paginationConfig.pageSizeLabel,
        }),
      ).toBeVisible();
      expect(
        screen.getByRole('button', { name: paginationConfig.nextPageLabel }),
      ).toBeVisible();
      expect(
        screen.getByRole('button', {
          name: paginationConfig.previousPageLabel,
        }),
      ).toBeVisible();
      const [_, pageLiveRegion] = screen.queryAllByRole('status');
      expect(pageLiveRegion).toHaveTextContent('1 of 3');
    });
  });

  describe('Sorting', () => {
    const onSort = vi.fn();
    const sortConfig = {
      onSort,
      title: 'Sort by',
      sortLabels: { ascending: 'Ascending', descending: 'Descending' },
    };
    const sortableMobileConfig = {
      ...mobileConfig,
      sort: {
        parametersLabel: 'Parameters',
        orderLabel: 'Order',
        applyLabel: 'Apply',
        clearLabel: 'Clear',
      },
    };
    const sortableColumns = columns.map((column) => ({
      ...column,
      sortable: column.id === 'age',
    }));

    it('should not make headers sortable without a sort config', () => {
      render(<DataGrid {...defaultProps} columns={sortableColumns} />);

      expect(
        screen.getByRole('columnheader', { name: 'Age' }),
      ).not.toHaveAttribute('aria-sort');
    });

    it('should not render the FilterBar on narrow viewports when no column is sortable', () => {
      (useMedia as Mock).mockReturnValue(true);
      render(
        <DataGrid
          {...defaultProps}
          columns={columns}
          mobileConfig={sortableMobileConfig}
          sortConfig={sortConfig}
        />,
      );

      expect(screen.queryByRole('toolbar')).not.toBeInTheDocument();
    });

    it('should render with initial sort state', () => {
      render(
        <DataGrid
          {...defaultProps}
          columns={sortableColumns}
          sortConfig={{
            ...sortConfig,
            initialSortValue: { columnId: 'age', direction: 'ascending' },
          }}
        />,
      );
      expect(screen.getByRole('columnheader', { name: 'Age' })).toHaveAttribute(
        'aria-sort',
        'ascending',
      );
    });

    it('should sort from the sheet instead of the headers in the responsive view', () => {
      (useMedia as Mock).mockReturnValue(true);
      render(
        <DataGrid
          {...defaultProps}
          columns={sortableColumns}
          mobileConfig={sortableMobileConfig}
          sortConfig={sortConfig}
        />,
      );

      expect(screen.queryByRole('columnheader')).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Sort by' })).toBeVisible();
    });

    it('should keep sorting from the headers on narrow viewports without a mobile config', () => {
      (useMedia as Mock).mockReturnValue(true);
      render(
        <DataGrid
          {...defaultProps}
          columns={sortableColumns}
          sortConfig={sortConfig}
        />,
      );

      expect(screen.getByRole('columnheader', { name: 'Age' })).toHaveAttribute(
        'aria-sort',
        'none',
      );
      expect(
        screen.queryByRole('button', { name: 'Sort by' }),
      ).not.toBeInTheDocument();
    });

    it('should announce the current sorting', async () => {
      render(
        <DataGrid
          {...defaultProps}
          columns={sortableColumns}
          sortConfig={sortConfig}
        />,
      );
      const status = screen.getByRole('status');
      const header = screen.getByRole('columnheader', { name: 'Age' });

      expect(status).toBeEmptyDOMElement();

      await userEvent.click(header);
      expect(status).toHaveTextContent('Sort by: Age, Ascending');

      await userEvent.click(header);
      expect(status).toHaveTextContent('Sort by: Age, Descending');

      await userEvent.click(header);
      expect(status).toBeEmptyDOMElement();
    });
  });

  describe('User interactions', () => {
    it('should place initial tab focus on the first header cell', async () => {
      render(<DataGrid {...defaultProps} />);
      const [firstHeader, secondHeader] = screen.getAllByRole('columnheader');

      expect(firstHeader).toHaveAttribute('tabIndex', '0');
      expect(secondHeader).toHaveAttribute('tabIndex', '-1');

      await userEvent.tab();

      expect(firstHeader).toHaveFocus();
    });

    it('should reset the active cell when data changes', async () => {
      const { rerender } = render(<DataGrid {...defaultProps} />);
      const cell = screen.getByText('Jonas Bergström');

      await userEvent.click(cell);
      rerender(<DataGrid {...defaultProps} data={members.slice(3, 7)} />);
      expect(document.querySelectorAll(':is(td, th)').length).toBe(25);
      expect(
        document.querySelectorAll(':is(td, th)[tabindex="-1"]').length,
      ).toBe(24);
      expect(
        document.querySelector(':is(td, th)[tabindex="0"]'),
      ).toHaveAttribute('data-x', '0');
      expect(
        document.querySelector(':is(td, th)[tabindex="0"]'),
      ).toHaveAttribute('data-y', '0');
    });

    it('should reset the active cell when visible columns change', async () => {
      sessionStorage.setItem(
        getGridStorageKey(columnPickerConfig.gridId),
        'full_name|age',
      );

      const { rerender } = render(
        <DataGrid
          {...defaultProps}
          columnPicker={<DataGridColumnPicker {...columnPickerConfig} />}
        />,
      );
      const cell = screen.getByText('Jonas Bergström');

      await userEvent.click(cell);

      const trigger = screen.getByRole('button', {
        name: columnPickerConfig.triggerLabel,
      });
      await userEvent.click(trigger);
      await userEvent.click(
        screen.getByRole('checkbox', { name: 'Subscription status' }),
      );

      rerender(<DataGrid {...defaultProps} />);
      expect(document.querySelectorAll(':is(td, th)').length).toBe(9);
      expect(
        document.querySelectorAll(':is(td, th)[tabindex="-1"]').length,
      ).toBe(8);
      expect(
        document.querySelector(':is(td, th)[tabindex="0"]'),
      ).toHaveAttribute('data-x', '0');
      expect(
        document.querySelector(':is(td, th)[tabindex="0"]'),
      ).toHaveAttribute('data-y', '0');
      sessionStorage.removeItem(getGridStorageKey(columnPickerConfig.gridId));
    });

    it('should reset the active cell when grid layout changes', async () => {
      (useMedia as Mock).mockReturnValue(true);

      const { rerender } = render(<DataGrid {...defaultProps} />);
      const cell = screen.getByText('Jonas Bergström');

      await userEvent.click(cell);

      rerender(<DataGrid {...defaultProps} mobileConfig={mobileConfig} />);
      expect(document.querySelectorAll(':is(td, th)').length).toBe(2);
      expect(
        document.querySelectorAll(':is(td, th)[tabindex="-1"]').length,
      ).toBe(1);
      expect(
        document.querySelector(':is(td, th)[tabindex="0"]'),
      ).toHaveAttribute('data-x', '0');
      expect(
        document.querySelector(':is(td, th)[tabindex="0"]'),
      ).toHaveAttribute('data-y', '0');
    });

    describe('keyboard navigation', () => {
      it('should move focus to the right and back to the left', async () => {
        render(<DataGrid {...defaultProps} />);
        const [firstHeader, secondHeader] = screen.getAllByRole('columnheader');

        await userEvent.tab();
        await userEvent.keyboard('{ArrowRight}');

        expect(secondHeader).toHaveFocus();
        expect(secondHeader).toHaveAttribute('tabIndex', '0');
        expect(firstHeader).toHaveAttribute('tabIndex', '-1');

        await userEvent.keyboard('{ArrowLeft}');

        expect(firstHeader).toHaveFocus();
        expect(firstHeader).toHaveAttribute('tabIndex', '0');
        expect(secondHeader).toHaveAttribute('tabIndex', '-1');
      });

      it('should move focus down into the first row and back up', async () => {
        render(<DataGrid {...defaultProps} />);
        const [firstHeader] = screen.getAllByRole('columnheader');
        const firstDataCell = within(
          screen.getAllByRole('row')[1],
        ).getAllByRole('gridcell')[0];

        await userEvent.tab();
        await userEvent.keyboard('{ArrowDown}');

        expect(firstDataCell).toHaveFocus();
        expect(firstDataCell).toHaveAttribute('tabIndex', '0');
        expect(firstHeader).toHaveAttribute('tabIndex', '-1');

        await userEvent.keyboard('{ArrowUp}');

        expect(firstHeader).toHaveFocus();
        expect(firstHeader).toHaveAttribute('tabIndex', '0');
      });

      it('should not move focus left of the first column', async () => {
        render(<DataGrid {...defaultProps} />);
        const [firstHeader] = screen.getAllByRole('columnheader');

        await userEvent.tab();
        await userEvent.keyboard('{ArrowLeft}');

        expect(firstHeader).toHaveFocus();
        expect(firstHeader).toHaveAttribute('tabIndex', '0');
      });

      it('should not move focus above the header row', async () => {
        render(<DataGrid {...defaultProps} />);
        const [firstHeader] = screen.getAllByRole('columnheader');

        await userEvent.tab();
        await userEvent.keyboard('{ArrowUp}');

        expect(firstHeader).toHaveFocus();
        expect(firstHeader).toHaveAttribute('tabIndex', '0');
      });

      it('should not move focus below the last row', async () => {
        render(<DataGrid {...defaultProps} />);
        const lastRowCell = within(
          screen.getAllByRole('row')[defaultProps.data.length],
        ).getAllByRole('gridcell')[0];

        await userEvent.tab();
        await userEvent.keyboard('{ArrowDown}');
        await userEvent.keyboard('{ArrowDown}');

        expect(lastRowCell).toHaveFocus();

        await userEvent.keyboard('{ArrowDown}');

        expect(lastRowCell).toHaveFocus();
        expect(lastRowCell).toHaveAttribute('tabIndex', '0');
      });

      it('should move focus to the last column with End and back with Home', async () => {
        render(<DataGrid {...defaultProps} />);
        const firstRowCells = within(
          screen.getAllByRole('row')[1],
        ).getAllByRole('gridcell');
        const firstCell = firstRowCells[0];
        const lastCell = firstRowCells[columns.length - 1];

        await userEvent.tab();
        await userEvent.keyboard('{ArrowDown}');
        await userEvent.keyboard('{End}');

        expect(lastCell).toHaveFocus();
        expect(lastCell).toHaveAttribute('tabIndex', '0');
        expect(firstCell).toHaveAttribute('tabIndex', '-1');

        await userEvent.keyboard('{Home}');

        expect(firstCell).toHaveFocus();
        expect(firstCell).toHaveAttribute('tabIndex', '0');
        expect(lastCell).toHaveAttribute('tabIndex', '-1');
      });

      it('should not move focus when pressing Home in the first column', async () => {
        render(<DataGrid {...defaultProps} />);
        const [firstHeader] = screen.getAllByRole('columnheader');

        await userEvent.tab();
        await userEvent.keyboard('{Home}');

        expect(firstHeader).toHaveFocus();
        expect(firstHeader).toHaveAttribute('tabIndex', '0');
      });

      it('should not move focus when pressing End in the last column', async () => {
        render(<DataGrid {...defaultProps} />);
        const lastHeader =
          screen.getAllByRole('columnheader')[columns.length - 1];

        await userEvent.tab();
        await userEvent.keyboard('{End}');
        await userEvent.keyboard('{End}');

        expect(lastHeader).toHaveFocus();
        expect(lastHeader).toHaveAttribute('tabIndex', '0');
      });

      it('should move focus to the last cell with Control+End and back with Control+Home', async () => {
        render(<DataGrid {...defaultProps} />);
        const [firstHeader] = screen.getAllByRole('columnheader');
        const lastCell = within(
          screen.getAllByRole('row')[defaultProps.data.length],
        ).getAllByRole('gridcell')[columns.length - 1];

        await userEvent.tab();
        await userEvent.keyboard('{Control>}{End}{/Control}');

        expect(lastCell).toHaveFocus();
        expect(lastCell).toHaveAttribute('tabIndex', '0');
        expect(firstHeader).toHaveAttribute('tabIndex', '-1');

        await userEvent.keyboard('{Control>}{Home}{/Control}');

        expect(firstHeader).toHaveFocus();
        expect(firstHeader).toHaveAttribute('tabIndex', '0');
        expect(lastCell).toHaveAttribute('tabIndex', '-1');
      });

      it('should not move focus when pressing Control+Home on the first cell', async () => {
        render(<DataGrid {...defaultProps} />);
        const [firstHeader] = screen.getAllByRole('columnheader');

        await userEvent.tab();
        await userEvent.keyboard('{Control>}{Home}{/Control}');

        expect(firstHeader).toHaveFocus();
        expect(firstHeader).toHaveAttribute('tabIndex', '0');
      });

      it('should not move focus when pressing Control+End on the last cell', async () => {
        render(<DataGrid {...defaultProps} />);
        const lastCell = within(
          screen.getAllByRole('row')[defaultProps.data.length],
        ).getAllByRole('gridcell')[columns.length - 1];

        await userEvent.tab();
        await userEvent.keyboard('{Control>}{End}{/Control}');
        await userEvent.keyboard('{Control>}{End}{/Control}');

        expect(lastCell).toHaveFocus();
        expect(lastCell).toHaveAttribute('tabIndex', '0');
      });

      it('should move focus down five rows with PageDown and back with PageUp', async () => {
        const data = Array.from({ length: 12 }, () => members[0]);
        render(<DataGrid {...defaultProps} data={data} />);
        const secondHeader = screen.getAllByRole('columnheader')[1];
        const fifthRowCell = within(screen.getAllByRole('row')[5]).getAllByRole(
          'gridcell',
        )[1];
        const tenthRowCell = within(
          screen.getAllByRole('row')[10],
        ).getAllByRole('gridcell')[1];

        await userEvent.tab();
        await userEvent.keyboard('{ArrowRight}');
        await userEvent.keyboard('{PageDown}');

        expect(fifthRowCell).toHaveFocus();
        expect(fifthRowCell).toHaveAttribute('tabIndex', '0');
        expect(secondHeader).toHaveAttribute('tabIndex', '-1');

        await userEvent.keyboard('{PageDown}');

        expect(tenthRowCell).toHaveFocus();
        expect(tenthRowCell).toHaveAttribute('tabIndex', '0');
        expect(fifthRowCell).toHaveAttribute('tabIndex', '-1');

        await userEvent.keyboard('{PageUp}');

        expect(fifthRowCell).toHaveFocus();
        expect(fifthRowCell).toHaveAttribute('tabIndex', '0');
        expect(tenthRowCell).toHaveAttribute('tabIndex', '-1');
      });

      it('should clamp PageDown and PageUp to the last and first rows', async () => {
        render(<DataGrid {...defaultProps} />);
        const [firstHeader] = screen.getAllByRole('columnheader');
        const lastRowCell = within(
          screen.getAllByRole('row')[defaultProps.data.length],
        ).getAllByRole('gridcell')[0];

        await userEvent.tab();
        await userEvent.keyboard('{PageDown}');

        expect(lastRowCell).toHaveFocus();
        expect(lastRowCell).toHaveAttribute('tabIndex', '0');
        expect(firstHeader).toHaveAttribute('tabIndex', '-1');

        await userEvent.keyboard('{PageUp}');

        expect(firstHeader).toHaveFocus();
        expect(firstHeader).toHaveAttribute('tabIndex', '0');
        expect(lastRowCell).toHaveAttribute('tabIndex', '-1');
      });

      it('should not move focus above the header row when pressing PageUp', async () => {
        render(<DataGrid {...defaultProps} />);
        const [firstHeader] = screen.getAllByRole('columnheader');

        await userEvent.tab();
        await userEvent.keyboard('{PageUp}');

        expect(firstHeader).toHaveFocus();
        expect(firstHeader).toHaveAttribute('tabIndex', '0');
      });

      it('should not move focus below the last row when pressing PageDown', async () => {
        render(<DataGrid {...defaultProps} />);
        const lastRowCell = within(
          screen.getAllByRole('row')[defaultProps.data.length],
        ).getAllByRole('gridcell')[0];

        await userEvent.tab();
        await userEvent.keyboard('{PageDown}');

        expect(lastRowCell).toHaveFocus();

        await userEvent.keyboard('{PageDown}');

        expect(lastRowCell).toHaveFocus();
        expect(lastRowCell).toHaveAttribute('tabIndex', '0');
      });
    });

    describe('mouse navigation', () => {
      it('should move focus to the clicked cell', async () => {
        render(<DataGrid {...defaultProps} />);
        const [firstHeader] = screen.getAllByRole('columnheader');
        const target = within(screen.getAllByRole('row')[2]).getAllByRole(
          'gridcell',
        )[1];

        await userEvent.click(target);

        expect(target).toHaveFocus();
        expect(target).toHaveAttribute('tabIndex', '0');
        expect(firstHeader).toHaveAttribute('tabIndex', '-1');
      });

      it('should keep focus when the active cell is clicked again', async () => {
        render(<DataGrid {...defaultProps} />);
        const [firstHeader] = screen.getAllByRole('columnheader');

        await userEvent.click(firstHeader);

        expect(firstHeader).toHaveFocus();
        expect(firstHeader).toHaveAttribute('tabIndex', '0');
      });
    });
  });

  describe('on narrow viewports', () => {
    beforeEach(() => {
      (useMedia as Mock).mockReturnValue(true);
    });

    it('should query the default mobile breakpoint', () => {
      render(<DataGrid {...defaultProps} />);

      expect(useMedia).toHaveBeenCalledWith('(max-width: 768px)');
    });

    it('should query a custom mobile breakpoint', () => {
      render(<DataGrid {...defaultProps} mobileBreakpoint={1024} />);

      expect(useMedia).toHaveBeenCalledWith('(max-width: 1024px)');
    });

    it('should render a grid with one-cell rows from the mobile config', () => {
      render(<DataGrid {...defaultProps} mobileConfig={mobileConfig} />);

      expect(screen.getByRole('grid')).toBeVisible();
      expect(screen.getAllByRole('row')).toHaveLength(defaultProps.data.length);
      expect(screen.getAllByRole('gridcell')).toHaveLength(
        defaultProps.data.length,
      );
      expect(screen.getByText('Members')).toBeVisible();
      expect(screen.getByText('Elena Martínez')).toBeVisible();
      expect(screen.getByText('Jonas Bergström')).toBeVisible();
      expect(screen.getByText('30')).toBeVisible();
      expect(screen.getByText('€39.99')).toBeVisible();
    });

    it('should initially load with skeletons', () => {
      render(
        <DataGrid
          {...defaultProps}
          mobileConfig={mobileConfig}
          data={[]}
          isLoading
        />,
      );
      const grid = screen.getByRole('grid', { name: 'Members' });
      expect(grid).toBeVisible();
      expect(grid).toHaveAttribute('aria-busy', 'true');
      expect(screen.getAllByRole('row').length).toBe(10);
      expect(screen.getAllByTestId('skeleton-row').length).toBe(10);
    });

    it('should keep the full table view  when no mobile config is provided', () => {
      render(<DataGrid {...defaultProps} />);

      expect(screen.getByRole('grid', { name: 'Members' })).toBeVisible();
      expect(screen.queryAllByRole('gridcell').length).toBe(10);
    });
  });

  it('should keep the full table on wide viewports when a mobile config is provided', () => {
    render(<DataGrid {...defaultProps} mobileConfig={mobileConfig} />);

    expect(screen.getByRole('grid', { name: 'Members' })).toBeVisible();
    expect(screen.getAllByRole('gridcell').length).toBe(10);
  });

  it('should meet accessibility guidelines', async () => {
    const { container } = render(<DataGrid {...defaultProps} role="grid" />);
    const actual = await axe(container);
    expect(actual).toHaveNoViolations();
  });
});
