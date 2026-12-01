import { memo, useState } from 'react';
import classes from './Toolbar.module.css';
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
import { SearchBar } from './components/SearchBar/SearchBar.js';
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
  const [sortOpen, setSortOpen] = useState(false);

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
        <SearchBar
          searchBarConfig={searchBarConfig}
          searchQuery={searchQuery}
          isMobile={isMobile}
          isLoading={isLoading}
        />
        {!isMobile && columnPicker}
      </div>
    </div>
  );
};

export const Toolbar = memo(ToolbarComponent) as typeof ToolbarComponent;
