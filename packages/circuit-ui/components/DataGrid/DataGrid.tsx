'use client';

import {
  type Ref,
  useCallback,
  useEffect,
  useId,
  useRef,
  type HTMLAttributes,
  useState,
  useMemo,
} from 'react';
import { TableHeader } from './components/TableHeader/TableHeader.js';
import { Row } from './components/Row/Row.js';
import {
  isArrowDown,
  isArrowLeft,
  isArrowRight,
  isArrowUp,
  isControlEnd,
  isControlHome,
  isEnd,
  isHome,
  isPageDown,
  isPageUp,
} from '../../util/key-codes.js';
import classes from './DataGrid.module.css';
import { clsx } from '../../styles/clsx.js';
import { applyMultipleRefs } from '../../util/refs.js';
import type {
  Column,
  MobileConfig,
  SortValue,
  WithColumnPicker,
  WithFilters,
  WithNoDataConfig,
  WithNoResultsConfig,
  WithSearchBar,
  WithPagination,
  WithSorting,
  FiltersConfig,
} from './types.js';
import { useMedia } from '../../hooks/useMedia/index.js';
import type { Locale } from '../../util/i18n.js';
import { useI18n } from '../../hooks/useI18n/useI18n.js';
import { utilClasses } from '../../styles/utility.js';
import { Toolbar } from './components/Toolbar/Toolbar.js';
import { getFilterKind } from './components/Toolbar/components/Filters/Filter/FilterService.js';
import { CircuitError } from '../../util/errors.js';
import type { FilterValues } from './components/Toolbar/components/Filters/FilterSheet/index.js';
import { StateScreen } from './components/StateScreen/StateScreen.js';
import { SkeletonGrid } from './components/SkeletonGrid/SkeletonGrid.js';

import { MobileRow } from './components/MobileRow/MobileRow.js';
import { isStringArray } from '../../util/type-check.js';
import { DataGridContext } from './DataGridContext.js';

export interface DataGridProps<P>
  extends WithPagination,
    HTMLAttributes<HTMLTableElement>,
    WithNoDataConfig,
    WithNoResultsConfig,
    WithSearchBar,
    WithFilters,
    WithSorting,
    WithColumnPicker {
  /**
   * The columns to display, in order. Each column defines its header label,
   * data type, and how to read and render the cell value from a record.
   */
  columns: Column<P>[];
  /**
   * The table's caption.
   * Captions help screen reader users understand what the table is about
   * and decide if they want to read it.
   */
  label: string;
  /**
   * The data to be displayed.
   * Columns use this data to render the content of each cell.
   */
  data: P[];
  /**
   * A function that computes a unique id per record.
   * Recommended for optimizing performance
   */
  getRowId?: (row: P) => string;
  /**
   * Configuration for the responsive mobile layout.
   * When provided, the grid renders with single-cell rows
   * on viewports at or below `mobileBreakpoint`. Use `slots`
   * to map column ids to the list item's content areas.
   * If omitted, the grid is displayed fully on all viewports.
   */
  mobileConfig?: MobileConfig<P>;
  /**
   * The maximum viewport width (in pixels) at which the responsive layout is
   * used, and filters and sorting are reduced to button controls.
   * @default 768
   */
  mobileBreakpoint?: number;
  /**
   * Whether data is being fetched.
   */
  isLoading?: boolean;
  /**
   * The number of placeholder rows displayed while the first batch of data
   * loads. Set it to the page size of the pagination.
   * @default 10
   */
  loadingRowCount?: number;
  /**
   * One or more [IETF BCP 47](https://en.wikipedia.org/wiki/IETF_language_tag)
   * locale identifiers such as `'de-DE'` or `['GB', 'en-US']`.
   * When passing an array, the first supported locale is used.
   */
  formattingLocale?: Locale;
  /**
   * A ref forwarded to the underlying `table` element (or to the list
   * element when the mobile layout is rendered).
   */
  ref?: Ref<HTMLTableElement>;
}

/**
 * The DataGrid component displays tabular data and allows users to navigate,
 * edit, and act on records directly within the table.
 */
export function DataGrid<P>({
  data,
  columns,
  getRowId,
  className,
  label,
  mobileConfig,
  formattingLocale: customFormattingLocale,
  mobileBreakpoint = 768,
  searchBarConfig,
  ref,
  filtersConfig,
  sortConfig,
  columnPickerConfig,
  pagination,
  loadingRowCount = 10,
  isLoading = false,
  noDataConfig,
  noResultsConfig,
  ...props
}: DataGridProps<P>) {
  const gridId = useId();
  const [searchQuery, setSearchQuery] = useState(
    searchBarConfig?.initialSearchQuery ?? '',
  );
  const [activeFilters, setActiveFilters] = useState<FilterValues>(
    filtersConfig?.initialFilters ?? {},
  );
  const [sort, setSort] = useState<SortValue | undefined>(
    sortConfig?.initialSortValue,
  );
  const [visibleColumns, setVisibleColumns] = useState(columns);
  const lastActiveCell = useRef<number[]>([0, 0]);

  useEffect(() => {
    try {
      if (!columnPickerConfig?.gridId) {
        setVisibleColumns(columns);
        return;
      }
      const storedColumns = sessionStorage
        .getItem(`cui-grid-${columnPickerConfig?.gridId}-visible-columns`)
        ?.split('|');
      const isValid =
        !!storedColumns &&
        isStringArray(storedColumns) &&
        storedColumns.length > 0;
      const colsToUse = isValid
        ? columns.filter(({ id }) => storedColumns.includes(id))
        : columns;
      // for stale column ids that no longer apply,
      // clear up the session storage and default back to `columns`
      if (colsToUse.length === 0) {
        sessionStorage.removeItem(
          `cui-grid-${columnPickerConfig?.gridId}-visible-columns`,
        );
        setVisibleColumns(columns);
      } else {
        setVisibleColumns(colsToUse);
      }
    } catch {
      setVisibleColumns(columns);
    }
  }, [columns, columnPickerConfig?.gridId]);

  const isMobile = useMedia(`(max-width: ${mobileBreakpoint}px)`);
  const isMobileView = isMobile && mobileConfig !== undefined;
  const { formattingLocale } = useI18n({
    formattingLocale: customFormattingLocale,
  });
  const internalRef = useRef<HTMLTableElement>(null);

  const onSearchChange = useCallback(
    (query: string) => {
      if (searchBarConfig) {
        searchBarConfig.onSearch(query, {});
        setSearchQuery(query);
        setActiveFilters({});
      }
    },
    [searchBarConfig],
  );

  const onActiveFiltersChange: FiltersConfig['onFilter'] = useCallback(
    (...args) => {
      const [filters] = args;
      setActiveFilters(filters);
      filtersConfig?.onFilter(...args);
    },
    [filtersConfig],
  );

  const onSortChange = useCallback(
    (value?: SortValue) => {
      setSort(value);
      sortConfig?.onSort(value);
    },
    [sortConfig],
  );

  const updateActiveCell = useCallback(
    (newX: number, newY: number, focus: boolean, bypass?: boolean) => {
      const table = internalRef.current;
      if (!table) {
        return;
      }
      const [currentX, currentY] = lastActiveCell.current;
      if (newX !== currentX || newY !== currentY || bypass) {
        lastActiveCell.current = [newX, newY];
        let newActiveCell: HTMLTableCellElement | null;
        newActiveCell = table.querySelector<HTMLTableCellElement>(
          `[data-x="${newX}"][data-y="${newY}"]`,
        );

        // fallback to (0,0)
        if (newActiveCell === null) {
          newActiveCell = table.querySelector<HTMLTableCellElement>(
            `[data-x="0"][data-y="0"]`,
          );
          lastActiveCell.current = [0, 0];
        }
        const activeCell = table?.querySelector(':is(td, th)[tabindex="0"]');

        activeCell?.setAttribute('tabindex', '-1');
        newActiveCell?.setAttribute('tabindex', '0');
        if (focus && !newActiveCell?.contains(document.activeElement)) {
          newActiveCell?.focus();
        }
      }
    },
    [],
  );

  const handleClickEvent = useCallback(
    (event: MouseEvent) => {
      const target = (event.target as HTMLTableCellElement).closest('th, td');
      if (!target) {
        return;
      }
      const newX = Number(target.getAttribute('data-x') ?? 0);
      const newY = Number(target.getAttribute('data-y') ?? 0);

      updateActiveCell(newX, newY, true);
    },
    [updateActiveCell],
  );

  const handleKeyboardEvent = useCallback(
    (event: KeyboardEvent) => {
      const totalRows = isMobileView
        ? Math.max(data.length - 1, 0)
        : data.length;
      const activeCell = (event.target as HTMLTableCellElement).closest(
        'th, td',
      );

      // ignore event when navigating inside a built-in interactive cell elements
      // that use `useFocusList`, like row actions.
      if ((event.target as HTMLElement).hasAttribute('data-focus-list')) {
        return;
      }
      const currentX = Number(activeCell?.getAttribute('data-x') ?? 0);
      const currentY = Number(activeCell?.getAttribute('data-y') ?? 0);
      let newX = currentX;
      let newY = currentY;
      if (isArrowUp(event) && currentY > 0) {
        newY = currentY - 1;
      }
      if (isArrowDown(event) && currentY < totalRows) {
        newY = currentY + 1;
      }
      if (!isMobileView) {
        if (isArrowRight(event) && currentX < visibleColumns.length - 1) {
          newX = currentX + 1;
        }
        if (isArrowLeft(event) && currentX > 0) {
          newX = currentX - 1;
        }
        if (isHome(event)) {
          newX = 0;
        }
        if (isEnd(event)) {
          newX = visibleColumns.length - 1;
        }
      }

      if (isPageUp(event)) {
        newY = Math.max(0, currentY - 5);
      }
      if (isPageDown(event)) {
        newY = Math.min(totalRows, currentY + 5);
      }

      if (isControlHome(event)) {
        newY = 0;
        newX = 0;
      }
      if (isControlEnd(event)) {
        newY = totalRows;
        newX = isMobileView ? 0 : visibleColumns.length - 1;
      }
      if (newX !== currentX || newY !== currentY) {
        event.preventDefault();
      }
      updateActiveCell(newX, newY, true);
    },
    [data, visibleColumns, isMobileView, updateActiveCell],
  );

  useEffect(() => {
    const table = internalRef.current;
    if (!table) {
      return undefined;
    }
    table.addEventListener('keydown', handleKeyboardEvent);
    table.addEventListener('click', handleClickEvent);
    return () => {
      table.removeEventListener('keydown', handleKeyboardEvent);
      table.removeEventListener('click', handleClickEvent);
    };
  }, [handleKeyboardEvent, handleClickEvent]);

  // When the data or the view change,
  // reset the tabbing coordinates to (0,0)
  // biome-ignore lint/correctness/useExhaustiveDependencies: we want to apply this effect whenever visibleColumns or isMobileView change
  useEffect(() => {
    const table = internalRef.current;
    if (!table || !data.length) {
      return;
    }

    updateActiveCell(0, 0, false, true);
  }, [data, visibleColumns, isMobileView, updateActiveCell]);

  useEffect(() => {
    columns.forEach(({ width, id, type }) => {
      if (type.name === 'row-actions' || type.name === 'quick-actions') {
        return;
      }
      if (width) {
        internalRef.current?.style.setProperty(
          `--${id}-col-width`,
          `${width}px`,
        );
      }
    });
  }, [columns]);

  const onVisibleColumnChange = useCallback(
    (value: string[]) => {
      const newValue = columns.filter(({ id }) => value.includes(id));
      setVisibleColumns(newValue);
      try {
        sessionStorage.setItem(
          `cui-grid-${columnPickerConfig?.gridId}-visible-columns`,
          value.join('|'),
        );
      } catch {
        // Ignore storage errors (e.g. disabled storage or quota exceeded)
      }
    },
    [columns, columnPickerConfig?.gridId],
  );

  const toolBarFiltersConfig = useMemo(
    () =>
      filtersConfig && columns.some((column) => getFilterKind(column))
        ? { ...filtersConfig, onFilter: onActiveFiltersChange }
        : undefined,
    [filtersConfig, columns, onActiveFiltersChange],
  );

  const mobileSortConfig = mobileConfig?.sort;
  const filterBarSortConfig = useMemo(
    () =>
      sortConfig && mobileSortConfig && columns.some(({ sortable }) => sortable)
        ? { ...sortConfig, ...mobileSortConfig, onSort: onSortChange }
        : undefined,
    [sortConfig, mobileSortConfig, columns, onSortChange],
  );

  if (
    process.env.NODE_ENV !== 'production' &&
    process.env.NODE_ENV !== 'test' &&
    sortConfig &&
    mobileConfig &&
    !mobileConfig.sort &&
    columns.some(({ sortable }) => sortable)
  ) {
    throw new CircuitError(
      'DataGrid',
      'The `mobileConfig` is missing the `sort` labels. They are required to sort in the responsive view when the grid has a `sortConfig`.',
    );
  }

  if (
    process.env.NODE_ENV !== 'production' &&
    process.env.NODE_ENV !== 'test' &&
    (toolBarFiltersConfig || searchBarConfig) &&
    !noResultsConfig
  ) {
    throw new CircuitError(
      'DataGrid',
      'The `noResultsConfig` is required when using the search or filter features.',
    );
  }

  const sortedColumn = sort && columns.find(({ id }) => id === sort.columnId);
  const sortAnnouncement =
    sortConfig && sort && sortedColumn
      ? `${sortConfig.title}: ${sortedColumn.label}, ${sortConfig.sortLabels[sort.direction]}`
      : '';

  const showToolbar =
    toolBarFiltersConfig ||
    searchBarConfig ||
    columnPickerConfig ||
    (isMobile && filterBarSortConfig);

  const hasActiveSearch = searchQuery || Object.keys(activeFilters).length > 0;

  const showSkeletons = data.length === 0 && isLoading;
  const isEmptyState = data.length === 0 && !isLoading && !hasActiveSearch;
  const isEmptyResults = data.length === 0 && !isLoading && hasActiveSearch;

  const gridRefs = useMemo(() => applyMultipleRefs(ref, internalRef), [ref]);

  const contextValue = useMemo(() => ({ count: data.length }), [data.length]);

  if (isEmptyState) {
    return <StateScreen isLoading={isLoading} type="empty" {...noDataConfig} />;
  }

  return (
    <DataGridContext.Provider value={contextValue}>
      <div className={classes.wrapper}>
        {showToolbar && (
          <Toolbar
            isLoading={isLoading}
            searchBarConfig={
              searchBarConfig
                ? { ...searchBarConfig, onSearch: onSearchChange }
                : undefined
            }
            onVisibleColumnChange={onVisibleColumnChange}
            columns={columns}
            visibleColumns={visibleColumns}
            isMobile={isMobile}
            activeFilters={activeFilters}
            filtersConfig={toolBarFiltersConfig}
            searchQuery={searchQuery}
            columnPickerConfig={columnPickerConfig}
            sortConfig={filterBarSortConfig}
            sort={sort}
          />
        )}
        <div className={classes.table}>
          {isEmptyResults && noResultsConfig ? (
            <StateScreen
              isLoading={isLoading}
              isMobile={isMobile}
              type="no-results"
              {...noResultsConfig}
            />
          ) : (
            <table
              ref={gridRefs}
              className={clsx(
                classes.base,
                isMobileView && classes['mobile-view'],
                isLoading && classes.loading,
                className,
              )}
              // biome-ignore lint/a11y/noNoninteractiveElementToInteractiveRole: grid is valid role for table
              role="grid"
              inert={isLoading}
              aria-busy={isLoading}
              {...props}
            >
              <caption className={utilClasses.hideVisually}>{label}</caption>
              {!isMobileView && (
                <TableHeader
                  columns={visibleColumns}
                  sort={sort}
                  onSortChange={sortConfig ? onSortChange : undefined}
                />
              )}

              <tbody>
                {showSkeletons ? (
                  <SkeletonGrid
                    gridId={gridId}
                    isMobile={isMobileView}
                    pageSize={loadingRowCount}
                    columns={visibleColumns}
                  />
                ) : (
                  data.map((value, index) =>
                    isMobileView ? (
                      <MobileRow
                        columns={columns}
                        formattingLocale={formattingLocale}
                        key={getRowId ? getRowId(value) : `${gridId}-${index}`}
                        rowIndex={index}
                        rowId={
                          getRowId ? getRowId(value) : `${gridId}-${index}`
                        }
                        data={value}
                        mobileConfig={mobileConfig}
                      />
                    ) : (
                      <Row
                        rowIndex={index}
                        key={getRowId ? getRowId(value) : `${gridId}-${index}`}
                        columns={visibleColumns}
                        formattingLocale={formattingLocale}
                        data={value}
                      />
                    ),
                  )
                )}
              </tbody>
            </table>
          )}
        </div>
        {pagination}
        <div
          role="status"
          aria-live="polite"
          className={utilClasses.hideVisually}
        >
          {sortAnnouncement}
        </div>
      </div>
    </DataGridContext.Provider>
  );
}
