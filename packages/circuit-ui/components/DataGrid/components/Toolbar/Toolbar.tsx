import { memo, useCallback, useState } from 'react';
import classes from './Toolbar.module.css';
import type {
  MobileSortConfig,
  SortValue,
  WithColumnPicker,
  WithFilters,
  WithSearchBar,
  SortConfig,
} from '../../types.js';
import { Sort } from '@sumup-oss/icons';
import { TriggerButton } from './components/TriggerButton/TriggerButton.js';
import { SortSheet } from './components/SortSheet/index.js';

export interface ToolbarProps
  extends WithColumnPicker,
    WithSearchBar,
    WithFilters {
  isMobileView?: boolean;
  /**
   * The sort configuration, with the labels of the sort sheet.
   */
  sortConfig?: SortConfig & MobileSortConfig;
  sort?: SortValue;
}

const ToolbarComponent = ({
  isMobileView,
  searchBar,
  columnPicker,
  filters,
  sortConfig,
  sort,
}: ToolbarProps) => {
  const [sortOpen, setSortOpen] = useState(false);

  const closeSortSheet = useCallback(() => setSortOpen(false), []);

  return (
    <div role="toolbar" className={classes.base}>
      {filters}
      <div className={classes.tools}>
        {isMobileView && sortConfig && (
          <>
            <TriggerButton icon={Sort} onClick={() => setSortOpen(true)}>
              {sortConfig.title}
            </TriggerButton>
            <SortSheet
              open={sortOpen}
              onClose={closeSortSheet}
              value={sort}
              {...sortConfig}
              onApply={sortConfig.onSort}
            />
          </>
        )}
        {searchBar}
        {!isMobileView && columnPicker}
      </div>
    </div>
  );
};

export const Toolbar = memo(ToolbarComponent) as typeof ToolbarComponent;
