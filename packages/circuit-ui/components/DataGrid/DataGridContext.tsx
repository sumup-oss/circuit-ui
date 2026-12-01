'use client';

import {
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

export type DataGridContextValue = {
  /**
   * The number of rows the grid is currently displaying.
   */
  count: number;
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
  /**
   * Whether the grid is displayed in the responsive layout, in which filters
   * and sorting are reduced to button controls.
   */
  isMobile?: boolean;
  /**
   * Whether data is being fetched.
   */
  isLoading?: boolean;
  /**
   * The current search query. It is an empty string when the grid has no
   * search bar or the search is empty.
   */
  searchQuery: string;
  /**
   * Changes the search query the grid displays and counts as active. It does
   * not notify the consumer: the search bar does that with its `onSearch`
   * callback.
   */
  setSearchQuery: (query: string) => void;
  /**
   * The currently applied filters, by column id.
   */
  activeFilters: FilterValues;
  /**
   * Changes the filters the grid displays and counts as active. It does not
   * notify the consumer: the filters do that with their `onFilter` callback.
   */

  setActiveFilters: (filters: FilterValues) => void;
};

export const DataGridContext = createContext<DataGridContextValue | null>(null);

type StateKeys = 'searchQuery' | 'activeFilters';

export type DataGridProviderProps = Omit<
  DataGridContextValue,
  | StateKeys
  | 'visibleColumnIds'
  | 'setVisibleColumnIds'
  | 'setSearchQuery'
  | 'setActiveFilters'
> & {
  /**
   * Presets the search query on the first render.
   */
  initialSearchQuery?: string;
  /**
   * Presets the active filters on the first render.
   */
  initialFilters?: FilterValues;
  children: ReactNode;
};

/**
 * Owns the interactive state of the grid: its search query, active filters
 * and visible columns. It shares them with the grid and the components
 * rendered in its slots, along with the rest of the grid's state.
 */
export function DataGridProvider({
  children,
  initialSearchQuery = '',
  initialFilters,
  ...gridState
}: DataGridProviderProps) {
  const [selectedColumnIds, setVisibleColumnIds] = useState<string[]>();
  const [searchQuery, setSearchQueryValue] = useState(initialSearchQuery);
  const [activeFilters, setActiveFilters] = useState<FilterValues>(
    initialFilters ?? {},
  );

  const setSearchQuery = useCallback((query: string) => {
    setSearchQueryValue(query);
    setActiveFilters({});
  }, []);

  const { count, columns } = gridState;

  // Falls back to all columns when the selection matches none of them.
  const visibleColumnIds = useMemo(() => {
    const allIds = columns.map(({ id }) => id);
    const selectedIds = selectedColumnIds
      ? allIds.filter((id) => selectedColumnIds.includes(id))
      : allIds;
    return selectedIds.length > 0 ? selectedIds : allIds;
  }, [columns, selectedColumnIds]);

  const { isMobile, isLoading } = gridState;

  const value = useMemo(
    () => ({
      count,
      columns,
      visibleColumnIds,
      setVisibleColumnIds,
      isMobile,
      isLoading,
      searchQuery,
      setSearchQuery,
      activeFilters,
      setActiveFilters,
    }),
    [
      count,
      columns,
      visibleColumnIds,
      isMobile,
      isLoading,
      searchQuery,
      activeFilters,
      setSearchQuery,
    ],
  );

  return (
    <DataGridContext.Provider value={value}>
      {children}
    </DataGridContext.Provider>
  );
}

/**
 * Gives the components rendered in the grid's slots, such as the pagination, filters or column picker,
 * access to the state of the grid they belong to. Throws when called outside
 * of the grid. `slot` is the name of the prop the component belongs to.
 */
export function useDataGridContext(
  component?: string,
  slot?: string,
): DataGridContextValue {
  const context = useContext(DataGridContext);

  if (!context) {
    throw new CircuitError(
      component ?? 'DataGrid',
      `The component must be rendered inside the DataGrid, as its \`${slot}\` slot.`,
    );
  }

  return context;
}
