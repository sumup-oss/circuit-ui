import {
  memo,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useState,
  type ChangeEvent,
} from 'react';
import classes from './Toolbar.module.css';
import { SearchInput } from '../../../SearchInput/index.js';
import { ColumnPicker } from './components/ColumnPicker/ColumnPicker.js';
import type {
  Column,
  MobileSortConfig,
  SortValue,
  WithColumnPicker,
  WithFilters,
  WithSearchBar,
  SortConfig,
} from '../../types.js';
import { clsx } from '../../../../styles/clsx.js';
import { Filter as FilterIcon, Refresh, Sort } from '@sumup-oss/icons';
import { TriggerButton } from './components/TriggerButton/TriggerButton.js';
import { useTranslations } from '../../../../hooks/useTranslations/useTranslations.js';
import { translations } from './translations/index.js';
import { Status } from '../../../Status/index.js';
import type { FilterValue } from './components/Filters/Filter/types.js';
import { Filter } from './components/Filters/Filter/index.js';
import { Button } from '../../../Button/index.js';
import {
  FilterSheet,
  type FilterValues,
} from './components/Filters/FilterSheet/index.js';
import { SortSheet } from './components/SortSheet/index.js';
import { debounce } from '../../../../util/helpers.js';

export interface ToolbarProps<P>
  extends WithColumnPicker,
    WithSearchBar,
    WithFilters {
  onVisibleColumnChange: (value: string[]) => void;
  columns: Column<P>[];
  visibleColumns: Column<P>[];
  isMobile?: boolean;
  activeFilters: FilterValues;
  searchQuery: string;
  /**
   * The sort configuration, with the labels of the sort sheet.
   */
  sortConfig?: SortConfig & MobileSortConfig;
  sort?: SortValue;
  isLoading?: boolean;
}

const ToolbarComponent = <P,>({
  onVisibleColumnChange,
  columns,
  isMobile,
  visibleColumns,
  searchBarConfig,
  searchQuery,
  columnPickerConfig,
  activeFilters,
  filtersConfig,
  sortConfig,
  sort,
  isLoading,
}: ToolbarProps<P>) => {
  const filterCountId = useId();
  const {
    label: searchLabel,
    onSearch,
    clearLabel,
    debounceDelay,
  } = searchBarConfig ?? {};
  const [open, setOpen] = useState(false);
  const [searchDraft, setSearchDraft] = useState(searchQuery);
  const [sortOpen, setSortOpen] = useState(false);
  const { filtersLabel } = useTranslations({}, translations);
  const activeFiltersCount = Object.keys(activeFilters).length;

  useEffect(() => {
    setSearchDraft(searchQuery);
  }, [searchQuery]);

  const debouncedOnSearch = useMemo(
    () => (onSearch ? debounce(onSearch, debounceDelay ?? 0) : undefined),
    [debounceDelay, onSearch],
  );

  useEffect(
    () => () => {
      debouncedOnSearch?.cancel();
    },
    [debouncedOnSearch],
  );

  const onChange = useCallback(
    ({ target: { value: searchTerm } }: ChangeEvent<HTMLInputElement>) => {
      setSearchDraft(searchTerm);
      debouncedOnSearch?.(searchTerm);
    },
    [debouncedOnSearch],
  );

  const onClear = useCallback(() => {
    setSearchDraft('');
    // Clearing is immediate, so drop any pending debounced search.
    debouncedOnSearch?.cancel();
    onSearch?.('');
  }, [debouncedOnSearch, onSearch]);

  const onFilterChange = (column: string, filter?: FilterValue) => {
    const newValue = { ...activeFilters };
    if (filter === undefined) {
      delete newValue[column];
    } else {
      newValue[column] = filter;
    }
    if (searchBarConfig) {
      filtersConfig?.onFilter(newValue, searchQuery);
      return;
    }
    filtersConfig?.onFilter(newValue);
  };

  function onMobileFiltersChange(value: FilterValues) {
    if (searchBarConfig) {
      filtersConfig?.onFilter(value, searchQuery);
      return;
    }
    filtersConfig?.onFilter?.(value);
  }
  function clearAllFilters() {
    if (searchBarConfig) {
      filtersConfig?.onFilter({}, searchQuery);
      return;
    }
    filtersConfig?.onFilter?.({});
  }
  return (
    <div
      role="toolbar"
      className={clsx(
        classes.base,
        isMobile && classes['mobile-view'],
        (searchBarConfig || columnPickerConfig) &&
          !filtersConfig &&
          classes['flex-end'],
      )}
    >
      {!isMobile && filtersConfig && (
        <div className={classes['filters-wrapper']}>
          <div className={classes.filters}>
            {columns.map(({ type, id, filter, label, filterConfig }) => (
              <Filter
                disabled={isLoading}
                key={`${id}-filter`}
                labels={filterConfig?.labels}
                applyFilterLabel={filtersConfig.applyFilterLabel}
                clearFilterLabel={filtersConfig.clearFilterLabel}
                column={{ type, label, filter }}
                value={activeFilters[id]}
                variant="popover"
                onChange={(filterValue) => onFilterChange(id, filterValue)}
              />
            ))}
          </div>
          {activeFiltersCount > 0 && (
            <Button
              icon={Refresh}
              disabled={isLoading}
              onClick={clearAllFilters}
              className={classes['clear-button']}
              size="s"
              variant="tertiary"
            >
              {filtersConfig.clearAllLabel}
            </Button>
          )}
        </div>
      )}
      <div className={classes.tools}>
        {isMobile && (
          <div className={classes.wrapper}>
            {activeFiltersCount > 0 && (
              <Status
                aria-hidden
                id={filterCountId}
                className={classes.dot}
                variant="dot"
                color="special"
              >
                {`${activeFiltersCount} ${filtersLabel}`}
              </Status>
            )}
            {filtersConfig && (
              <>
                <TriggerButton
                  disabled={isLoading}
                  icon={FilterIcon}
                  onClick={() => setOpen(true)}
                  aria-describedby={filterCountId}
                >
                  {filtersLabel}
                </TriggerButton>
                <FilterSheet
                  open={open}
                  onClose={() => setOpen(false)}
                  columns={columns}
                  values={activeFilters}
                  onApply={onMobileFiltersChange}
                  title={filtersLabel}
                  clearAllButtonLabel={filtersConfig.clearAllLabel}
                  applyButtonLabel={filtersConfig.applyFilterLabel}
                />
              </>
            )}
          </div>
        )}
        {isMobile && sortConfig && (
          <>
            <TriggerButton
              disabled={isLoading}
              icon={Sort}
              onClick={() => setSortOpen(true)}
            >
              {sortConfig.title}
            </TriggerButton>
            <SortSheet
              open={sortOpen}
              onClose={() => setSortOpen(false)}
              columns={columns}
              value={sort}
              {...sortConfig}
              onApply={sortConfig.onSort}
            />
          </>
        )}
        {searchLabel && onSearch && (
          <SearchInput
            label={searchLabel}
            disabled={!searchQuery && isLoading}
            hideLabel
            placeholder={searchLabel}
            size="s"
            onChange={onChange}
            className={classes.search}
            clearLabel={clearLabel}
            value={searchDraft}
            onClear={onClear}
          />
        )}
        {!isMobile && columnPickerConfig && (
          <ColumnPicker
            columns={columns}
            visibleColumns={visibleColumns}
            onChange={onVisibleColumnChange}
            {...columnPickerConfig}
          />
        )}
      </div>
    </div>
  );
};

export const Toolbar = memo(ToolbarComponent) as typeof ToolbarComponent;
