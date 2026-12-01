import { memo, useState } from 'react';
import classes from './Toolbar.module.css';
import type {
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
import { SortSheet } from './components/SortSheet/index.js';
import { SearchBar } from './components/SearchBar/SearchBar.js';

export interface ToolbarProps
  extends WithColumnPicker,
    WithSearchBar,
    WithFilters {
  isMobile?: boolean;
  searchQuery: string;
  /**
   * The sort configuration, with the labels of the sort sheet.
   */
  sortConfig?: SortConfig & MobileSortConfig;
  sort?: SortValue;
}

const ToolbarComponent = ({
  isMobile,
  searchBarConfig,
  columnPicker,
  filters,
  sortConfig,
  sort,
}: ToolbarProps) => {
  const [sortOpen, setSortOpen] = useState(false);

  return (
    <div
      role="toolbar"
      className={clsx(classes.base, isMobile && classes['mobile-view'])}
    >
      {filters}
      <div className={classes.tools}>
        {isMobile && sortConfig && (
          <>
            <TriggerButton icon={Sort} onClick={() => setSortOpen(true)}>
              {sortConfig.title}
            </TriggerButton>
            <SortSheet
              open={sortOpen}
              onClose={() => setSortOpen(false)}
              value={sort}
              {...sortConfig}
              onApply={sortConfig.onSort}
            />
          </>
        )}
        <SearchBar searchBarConfig={searchBarConfig} />
        {!isMobile && columnPicker}
      </div>
    </div>
  );
};

export const Toolbar = memo(ToolbarComponent) as typeof ToolbarComponent;
