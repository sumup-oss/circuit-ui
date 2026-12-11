'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { Filter as FilterIcon, Refresh } from '@sumup-oss/icons';

import classes from './Filters.module.css';
import type { FiltersConfig } from '../../../../types.js';
import {
  useDataGridColumns,
  useDataGridFilters,
  useDataGridMeta,
  useDataGridSearch,
} from '../../../../DataGridContext.js';
import { Button } from '../../../../../Button/index.js';
import { Status } from '../../../../../Status/index.js';
import { useTranslations } from '../../../../../../hooks/useTranslations/useTranslations.js';
import { translations } from '../../translations/index.js';
import { TriggerButton } from '../TriggerButton/TriggerButton.js';
import { Filter } from './Filter/Filter.js';
import { getFilterKind } from './Filter/FilterService.js';
import type { FilterValue, FilterValues } from './Filter/types.js';
import { FilterSheet } from './FilterSheet/FilterSheet.js';
import { useMedia } from '../../../../../../hooks/useMedia/index.js';

export type DataGridFiltersProps = FiltersConfig;

/**
 * The filters of the DataGrid. Pass it to the grid's `filters` slot. It
 * renders a filter for each column that has one, or a button that opens them
 * all in a sheet in the responsive layout. It renders nothing when none of the
 * columns has a filter.
 */
export function DataGridFilters({
  onFilter,
  applyFilterLabel,
  clearFilterLabel,
  clearAllLabel,
  initialFilters,
}: DataGridFiltersProps) {
  const { isLoading } = useDataGridMeta('DataGridFilters', 'filters');
  const { columns } = useDataGridColumns('DataGridFilters', 'filters');
  const { searchQuery } = useDataGridSearch('DataGridFilters', 'filters');
  const { activeFilters, setActiveFilters } = useDataGridFilters(
    'DataGridFilters',
    'filters',
  );
  const isMobile = useMedia('(max-width: 767px)');
  const filterCountId = useId();
  const [open, setOpen] = useState(false);
  const { filtersLabel } = useTranslations({}, translations);
  const activeFiltersCount = Object.keys(activeFilters).length;
  const hasSetInitialFilters = useRef(false);

  useEffect(() => {
    if (hasSetInitialFilters.current) {
      return;
    }
    if (initialFilters) {
      setActiveFilters(initialFilters);
      onFilter(initialFilters, searchQuery);
      hasSetInitialFilters.current = true;
    }
  }, [initialFilters, searchQuery, onFilter, setActiveFilters]);

  const hasFilters = columns.some((column) => getFilterKind(column));

  if (!hasFilters) {
    return null;
  }

  const applyFilters = (value: FilterValues) => {
    setActiveFilters(value);
    onFilter(value, searchQuery);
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
          clearAllButtonLabel={clearAllLabel}
          applyButtonLabel={applyFilterLabel}
        />
      </div>
    );
  }

  return (
    <div className={classes['filters-wrapper']}>
      <div className={classes.filters}>
        {columns.map(({ type, id, filter, label, filterConfig }) => (
          <Filter
            disabled={isLoading}
            key={`${id}-filter`}
            labels={filterConfig?.labels}
            applyFilterLabel={applyFilterLabel}
            clearFilterLabel={clearFilterLabel}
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
          {clearAllLabel}
        </Button>
      )}
    </div>
  );
}
