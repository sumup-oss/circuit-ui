import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
} from 'react';
import classes from './Toolbar.module.css';
import { SearchInput } from '../../../SearchInput/index.js';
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
import { Sort } from '@sumup-oss/icons';
import { TriggerButton } from './components/TriggerButton/TriggerButton.js';
import { Filters } from './components/Filters/Filters.js';
import { SortSheet } from './components/SortSheet/index.js';
import { debounce } from '../../../../util/helpers.js';
import type { FilterValues } from './components/Filters/Filter/types.js';

export interface ToolbarProps<P>
  extends WithColumnPicker,
    WithSearchBar,
    WithFilters {
  columns: Column<P>[];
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
  columns,
  isMobile,
  searchBarConfig,
  searchQuery,
  columnPicker,
  activeFilters,
  filtersConfig,
  sortConfig,
  sort,
  isLoading,
}: ToolbarProps<P>) => {
  const {
    label: searchLabel,
    onSearch,
    clearLabel,
    debounceDelay,
  } = searchBarConfig ?? {};
  const [searchDraft, setSearchDraft] = useState(searchQuery);
  const [sortOpen, setSortOpen] = useState(false);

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

  return (
    <div
      role="toolbar"
      className={clsx(
        classes.base,
        isMobile && classes['mobile-view'],
        (searchBarConfig || !!columnPicker) &&
          !filtersConfig &&
          classes['flex-end'],
      )}
    >
      {filtersConfig && (
        <Filters
          isMobile={isMobile}
          columns={columns}
          activeFilters={activeFilters}
          filtersConfig={filtersConfig}
          searchBarConfig={searchBarConfig}
          searchQuery={searchQuery}
          isLoading={isLoading}
        />
      )}
      <div className={classes.tools}>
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
        {!isMobile && columnPicker}
      </div>
    </div>
  );
};

export const Toolbar = memo(ToolbarComponent) as typeof ToolbarComponent;
