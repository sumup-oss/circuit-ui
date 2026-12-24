'use client';

import {
  type Context,
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useMemo,
  useState,
} from 'react';

import { CircuitError } from '../../util/errors.js';

import type { FilterValues } from './components/Toolbar/components/Filters/Filter/types.js';
import type { ColumnConfig } from './types.js';

export type DataGridMetaContextValue = {
  /**
   * The number of rows the grid is currently displaying.
   */
  count: number;
  /**
   * Whether data is being fetched.
   */
  isLoading?: boolean;
};

export type DataGridColumnsContextValue = {
  /**
   * The configuration of every column of the grid, in order.
   */
  // biome-ignore lint/suspicious/noExplicitAny: the context is not generic over the row type
  columns: ColumnConfig<any>[];
  /**
   * The ids of the columns the grid is currently displaying, in order.
   */
  visibleColumnIds: string[];
  /**
   * Changes which columns the grid displays. The grid keeps the order of
   * its `columns`, and ignores unknown ids.
   */
  setVisibleColumnIds: (ids: string[]) => void;
};

export type DataGridSearchContextValue = {
  /**
   * The current search query. It is an empty string when the grid has no
   * search bar or the search is empty.
   */
  searchQuery: string;
  /**
   * Changes the search query the grid displays and counts as active, clears
   * any active filters, and notifies the consumer through `onSearch`.
   */
  setSearchQuery: (query: string) => void;
  /**
   * Initializes the search query value without triggering `onSearch`
   */
  setInitialSearchQuery: (query: string) => void;
};

export type DataGridFiltersContextValue = {
  /**
   * The currently applied filters, by column id.
   */
  activeFilters: FilterValues;
  /**
   * Changes the filters the grid displays and counts as active, and notifies
   * the consumer through `onSearch`.
   */
  setActiveFilters: (filters: FilterValues) => void;
  /**
   * Initializes the filters value without triggering `onSearch`
   */
  setInitialFilters: (filters: FilterValues) => void;
};

export const DataGridMetaContext =
  createContext<DataGridMetaContextValue | null>(null);
export const DataGridColumnsContext =
  createContext<DataGridColumnsContextValue | null>(null);
const DataGridSearchContext = createContext<DataGridSearchContextValue | null>(
  null,
);
const DataGridFiltersContext =
  createContext<DataGridFiltersContextValue | null>(null);

export type DataGridProviderProps = DataGridMetaContextValue &
  Pick<DataGridColumnsContextValue, 'columns'> & {
    /**
     * A callback fired when the search query or active filters change.
     * Receives the current search query and active filters as arguments.
     * When the search query changes or is cleared, active filters are reset
     * and an empty object is passed as the second argument.
     */
    onSearch?: (query?: string, filters?: FilterValues) => void;
    children: ReactNode;
  };

/**
 * Owns the interactive state of the grid: its search query, active filters
 * and visible columns. It shares them with the grid and the components
 * rendered in its slots through separate contexts so that updates to one
 * slice do not re-render unrelated slot components.
 */
export function DataGridProvider({
  children,
  count,
  columns,
  isLoading,
  onSearch,
}: DataGridProviderProps) {
  const [selectedColumnIds, setVisibleColumnIds] = useState<string[]>();
  const [searchQuery, setSearchQueryValue] = useState('');
  const [activeFilters, setActiveFiltersValue] = useState<FilterValues>({});

  const setActiveFilters = useCallback(
    (filters: FilterValues) => {
      setActiveFiltersValue(filters);
      onSearch?.(searchQuery, filters);
    },
    [onSearch, searchQuery],
  );

  const setSearchQuery = useCallback(
    (query: string) => {
      setSearchQueryValue(query);
      setActiveFiltersValue((current) =>
        Object.keys(current).length > 0 ? {} : current,
      );
      onSearch?.(query, {});
    },
    [onSearch],
  );

  // Falls back to all columns when the selection matches none of them.
  const visibleColumnIds = useMemo(() => {
    const allIds = columns.map(({ id }) => id);
    const selectedIds = selectedColumnIds
      ? allIds.filter((id) => selectedColumnIds.includes(id))
      : allIds;
    return selectedIds.length > 0 ? selectedIds : allIds;
  }, [columns, selectedColumnIds]);

  const metaValue = useMemo(() => ({ count, isLoading }), [count, isLoading]);

  const columnsValue = useMemo(
    () => ({ columns, visibleColumnIds, setVisibleColumnIds }),
    [columns, visibleColumnIds],
  );

  const searchValue = useMemo(
    () => ({
      searchQuery,
      setSearchQuery,
      setInitialSearchQuery: setSearchQueryValue,
    }),
    [searchQuery, setSearchQuery],
  );

  const filtersValue = useMemo(
    () => ({
      activeFilters,
      setActiveFilters,
      setInitialFilters: setActiveFiltersValue,
    }),
    [activeFilters, setActiveFilters],
  );

  return (
    <DataGridMetaContext.Provider value={metaValue}>
      <DataGridColumnsContext.Provider value={columnsValue}>
        <DataGridSearchContext.Provider value={searchValue}>
          <DataGridFiltersContext.Provider value={filtersValue}>
            {children}
          </DataGridFiltersContext.Provider>
        </DataGridSearchContext.Provider>
      </DataGridColumnsContext.Provider>
    </DataGridMetaContext.Provider>
  );
}

function useRequiredContext<T>(
  context: Context<T | null>,
  component?: string,
  slot?: string,
): T {
  const value = useContext(context);

  if (!value) {
    throw new CircuitError(
      'DataGrid',
      `The ${component} component must be rendered inside the DataGrid, as its \`${slot}\` slot.`,
    );
  }

  return value;
}

export function useDataGridMeta(
  component?: string,
  slot?: string,
): DataGridMetaContextValue {
  return useRequiredContext(DataGridMetaContext, component, slot);
}

export function useDataGridColumns(
  component?: string,
  slot?: string,
): DataGridColumnsContextValue {
  return useRequiredContext(DataGridColumnsContext, component, slot);
}

export function useDataGridSearch(
  component?: string,
  slot?: string,
): DataGridSearchContextValue {
  return useRequiredContext(DataGridSearchContext, component, slot);
}

export function useDataGridFilters(
  component?: string,
  slot?: string,
): DataGridFiltersContextValue {
  return useRequiredContext(DataGridFiltersContext, component, slot);
}
