import { useId, useState } from 'react';
import { Filter as FilterIcon, Refresh } from '@sumup-oss/icons';

import classes from './Filters.module.css';
import type { Column, WithFilters, WithSearchBar } from '../../../../types.js';
import { Button } from '../../../../../Button/index.js';
import { Status } from '../../../../../Status/index.js';
import { useTranslations } from '../../../../../../hooks/useTranslations/useTranslations.js';
import { translations } from '../../translations/index.js';
import { TriggerButton } from '../TriggerButton/TriggerButton.js';
import { Filter } from './Filter/Filter.js';
import type { FilterValue, FilterValues } from './Filter/types.js';
import { FilterSheet } from './FilterSheet/FilterSheet.js';

export interface FiltersProps<P> extends WithFilters, WithSearchBar {
  columns: Column<P>[];
  activeFilters: FilterValues;
  searchQuery: string;
  isMobile?: boolean;
  isLoading?: boolean;
}

export const Filters = <P,>({
  columns,
  activeFilters,
  filtersConfig,
  searchBarConfig,
  searchQuery,
  isMobile,
  isLoading,
}: FiltersProps<P>) => {
  const filterCountId = useId();
  const [open, setOpen] = useState(false);
  const { filtersLabel } = useTranslations({}, translations);
  const activeFiltersCount = Object.keys(activeFilters).length;

  const applyFilters = (value: FilterValues) => {
    if (searchBarConfig) {
      filtersConfig?.onFilter(value, searchQuery);
      return;
    }
    filtersConfig?.onFilter(value);
  };

  const onFilterChange = (column: string, filter?: FilterValue) => {
    const newValue = { ...activeFilters };
    if (filter === undefined) {
      delete newValue[column];
    } else {
      newValue[column] = filter;
    }
    applyFilters(newValue);
  };

  const clearAllFilters = () => applyFilters({});

  if (isMobile) {
    return (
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
              onApply={applyFilters}
              title={filtersLabel}
              clearAllButtonLabel={filtersConfig.clearAllLabel}
              applyButtonLabel={filtersConfig.applyFilterLabel}
            />
          </>
        )}
      </div>
    );
  }

  if (!filtersConfig) {
    return null;
  }

  return (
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
  );
};
