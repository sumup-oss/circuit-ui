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
} from './types.js';
import { useMedia } from '../../hooks/useMedia/index.js';
import type { Locale } from '../../util/i18n.js';
import { useI18n } from '../../hooks/useI18n/useI18n.js';
import { utilClasses } from '../../styles/utility.js';
import { Toolbar } from './components/Toolbar/Toolbar.js';
import { getFilterKind } from './components/Toolbar/components/Filters/Filter/FilterService.js';
import { CircuitError } from '../../util/errors.js';
import { StateScreen } from './components/StateScreen/StateScreen.js';
import { SkeletonGrid } from './components/SkeletonGrid/SkeletonGrid.js';

import { MobileRow } from './components/MobileRow/MobileRow.js';
import {
  DataGridProvider,
  type DataGridProviderProps,
  useDataGridColumns,
  useDataGridFilters,
  useDataGridSearch,
} from './DataGridContext.js';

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
   * A callback fired when the search query or active filters change.
   * Receives the current search query and active filters as arguments.
   * When the search query changes or is cleared, active filters are reset
   * and an empty object is passed as the second argument.
   */
  onSearch?: DataGridProviderProps['onSearch'];
  /**
   * A ref forwarded to the underlying `table` element.
   */
  ref?: Ref<HTMLTableElement>;
}

/**
 * The DataGrid component displays tabular data and allows users to navigate,
 * edit, and act on records directly within the table.
 */
export function DataGrid<P>(props: DataGridProps<P>) {
  const { columns, data, onSearch, isLoading = false } = props;

  return (
    <DataGridProvider
      count={data.length}
      columns={columns}
      isLoading={isLoading}
      onSearch={onSearch}
    >
      <DataGridContent {...props} />
    </DataGridProvider>
  );
}

function DataGridContent<P>({
  data,
  columns,
  getRowId,
  className,
  style,
  label,
  mobileBreakpoint = 768,
  mobileConfig,
  formattingLocale: customFormattingLocale,
  searchBar,
  ref,
  filters,
  sortConfig,
  columnPicker,
  pagination,
  loadingRowCount = 10,
  isLoading = false,
  noDataConfig,
  noResultsConfig,
  onSearch,
  ...props
}: DataGridProps<P>) {
  const gridId = useId();
  const isMobile = useMedia(`(max-width: ${mobileBreakpoint}px)`);
  const { visibleColumnIds } = useDataGridColumns();
  const { searchQuery } = useDataGridSearch();
  const { activeFilters } = useDataGridFilters();
  const [sort, setSort] = useState<SortValue | undefined>(
    sortConfig?.initialSortValue,
  );
  const lastActiveCell = useRef<number[]>([0, 0]);

  const visibleColumns = useMemo(
    () => columns.filter(({ id }) => visibleColumnIds.includes(id)),
    [columns, visibleColumnIds],
  );
  const isMobileView = isMobile && mobileConfig !== undefined;
  const { formattingLocale } = useI18n({
    formattingLocale: customFormattingLocale,
  });
  const internalRef = useRef<HTMLTableElement>(null);

  const hasActiveFilters = Object.keys(activeFilters).length > 0;

  const onSortChange = useCallback(
    (value?: SortValue) => {
      setSort(value);
      sortConfig?.onSort(value);
    },
    [sortConfig?.onSort],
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
        let newActiveCell = table.querySelector<HTMLTableCellElement>(
          `[data-x="${newX}"][data-y="${newY}"]`,
        );

        // fallback to (0,0)
        if (newActiveCell === null) {
          newActiveCell = table.querySelector<HTMLTableCellElement>(
            `[data-x="0"][data-y="0"]`,
          );
          lastActiveCell.current = [0, 0];
        }
        const activeCell = table.querySelector(':is(td, th)[tabindex="0"]');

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
    [data.length, visibleColumns.length, isMobileView, updateActiveCell],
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

  const columnWidthStyles = useMemo(() => {
    const styles: Record<`--${string}`, string> = {};
    columns.forEach(({ width, id, type }) => {
      if (type.name === 'row-actions' || type.name === 'quick-actions') {
        return;
      }
      if (width) {
        styles[`--${id}-col-width`] = `${width}px`;
      }
    });
    return styles;
  }, [columns]);

  const filtersSlot = columns.some((column) => getFilterKind(column))
    ? filters
    : undefined;

  const mobileSortConfig = mobileConfig?.sort;
  const toolbarSortConfig = useMemo(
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
    (filtersSlot || searchBar) &&
    !noResultsConfig
  ) {
    throw new CircuitError(
      'DataGrid',
      'The `noResultsConfig` is required when using the search or filter features.',
    );
  }

  if (
    process.env.NODE_ENV !== 'production' &&
    process.env.NODE_ENV !== 'test' &&
    (filtersSlot || searchBar) &&
    !onSearch
  ) {
    throw new CircuitError(
      'DataGrid',
      'The `onSearch` callback is required when using the search or filter features.',
    );
  }

  const sortedColumn = sort && columns.find(({ id }) => id === sort.columnId);
  const sortAnnouncement =
    sortConfig && sort && sortedColumn
      ? `${sortConfig.title}: ${sortedColumn.label}, ${sortConfig.sortLabels[sort.direction]}`
      : '';

  const showToolbar =
    filtersSlot ||
    searchBar ||
    (!isMobileView && columnPicker) ||
    (isMobile && toolbarSortConfig);

  const hasActiveSearch = searchQuery || hasActiveFilters;

  const showSkeletons = data.length === 0 && isLoading;
  const isEmptyState = data.length === 0 && !isLoading && !hasActiveSearch;
  const isEmptyResults = Boolean(
    data.length === 0 && !isLoading && hasActiveSearch && noResultsConfig,
  );

  const gridRefs = useMemo(() => applyMultipleRefs(ref, internalRef), [ref]);

  return (
    <>
      {isEmptyState && <StateScreen type="empty" {...noDataConfig} />}
      <div className={classes.wrapper} hidden={isEmptyState}>
        {showToolbar && (
          <Toolbar
            searchBar={searchBar}
            isMobileView={isMobileView}
            filters={filtersSlot}
            columnPicker={columnPicker}
            sortConfig={toolbarSortConfig}
            sort={sort}
          />
        )}
        <div className={classes.table}>
          {isEmptyResults && noResultsConfig && (
            <StateScreen
              isMobile={isMobile}
              type="no-results"
              {...noResultsConfig}
            />
          )}
          <table
            {...props}
            ref={gridRefs}
            className={clsx(
              classes.base,
              isMobileView && classes['mobile-view'],
              isLoading && classes.loading,
              className,
            )}
            style={{ ...columnWidthStyles, ...style }}
            // biome-ignore lint/a11y/noNoninteractiveElementToInteractiveRole: grid is valid role for table
            role="grid"
            hidden={isEmptyState || isEmptyResults}
            inert={isLoading}
            aria-busy={isLoading}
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
                  isMobileView={isMobileView}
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
                      rowId={getRowId ? getRowId(value) : `${gridId}-${index}`}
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
    </>
  );
}
