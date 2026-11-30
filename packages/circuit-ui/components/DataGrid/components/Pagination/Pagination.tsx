import { Select } from '../../../Select/index.js';
import type { PaginationConfig } from '../../types.js';
import classes from './Pagination.module.css';
import { IconButton } from '../../../Button/index.js';
import { ChevronLeft, ChevronRight } from '@sumup-oss/icons';
import type { ChangeEvent } from 'react';
import { Body } from '../../../Body/index.js';
import { useTranslations } from '../../../../hooks/useTranslations/useTranslations.js';
import { translations } from './translations/index.js';
import { CircuitError } from '../../../../util/errors.js';
import { useMedia } from '../../../../hooks/useMedia/index.js';
import { utilClasses } from '../../../../styles/utility.js';
import { useDataGridContext } from '../../DataGridContext.js';

const DEFAULT_OPTIONS = [
  {
    label: '10',
    value: 10,
  },
  {
    label: '25',
    value: 25,
  },
  {
    label: '50',
    value: 50,
  },
];

export type DataGridPaginationProps = PaginationConfig & {
  /**
   * Whether data is being fetched. Disables the controls.
   */
  isLoading?: boolean;
};

/**
 * The pagination controls of the DataGrid. Pass it to the grid's `pagination`
 * slot. It is hidden when the grid has no rows.
 */
export function DataGridPagination({
  currentPage = 1,
  pageSize = 10,
  pageSizeLabel,
  nextPageLabel,
  previousPageLabel,
  unknownPageTotalLabel,
  onPageChange,
  onPageSizeChange,
  totalPages,
  options,
  isLoading,
}: DataGridPaginationProps) {
  const { count } = useDataGridContext('DataGridPagination', 'pagination');
  const { of, announcement } = useTranslations({}, translations);
  const isMobile = useMedia('(max-width: 767px)', true);

  if (count === 0) {
    return null;
  }

  const isValueInOptions = (options ?? DEFAULT_OPTIONS).some(
    (option) => option.value === pageSize,
  );

  if (
    process.env.NODE_ENV !== 'production' &&
    process.env.NODE_ENV !== 'test' &&
    !isMobile &&
    !isValueInOptions
  ) {
    throw new CircuitError(
      'DataGrid Pagination',
      'The `pageSize` value must be one of the provided options`',
    );
  }

  if (
    process.env.NODE_ENV !== 'production' &&
    process.env.NODE_ENV !== 'test' &&
    totalPages === 'unknown' &&
    !unknownPageTotalLabel
  ) {
    throw new CircuitError(
      'DataGrid Pagination',
      'The `unknownPageTotalLabel` value must be provided when the total number of pages is unknown.',
    );
  }

  const onNextPageClick = () => {
    onPageChange(currentPage + 1);
  };

  const onPreviousPageClick = () => {
    onPageChange(currentPage - 1);
  };

  const onChange = (event: ChangeEvent<HTMLSelectElement>) => {
    onPageSizeChange(Number(event.target.value));
  };
  const announcementWithCount = announcement
    .replace('$currentPage', currentPage.toString())
    .replace('$count', count.toString());

  const totalPagesDisplay =
    totalPages === 'unknown' ? unknownPageTotalLabel : totalPages;

  const paginationAnnouncement = `${announcementWithCount} ${totalPagesDisplay}`;

  return (
    <div className={classes.base}>
      <div className={classes.controls}>
        <Select
          label={pageSizeLabel}
          size="s"
          disabled={isLoading}
          hideLabel
          onChange={onChange}
          options={options ?? DEFAULT_OPTIONS}
          value={
            isValueInOptions ? pageSize : (options ?? DEFAULT_OPTIONS)[0].value
          }
        />
        <Body aria-hidden size="s">
          {pageSizeLabel}
        </Body>
      </div>
      <div className={classes.controls}>
        <Body size="s" color="subtle">
          {currentPage} {of} {totalPagesDisplay}
        </Body>
        <IconButton
          className={classes.previous}
          disabled={currentPage === 1 || isLoading}
          onClick={onPreviousPageClick}
          icon={ChevronLeft}
          size="s"
        >
          {previousPageLabel}
        </IconButton>
        <IconButton
          className={classes.next}
          disabled={currentPage === totalPages || isLoading}
          onClick={onNextPageClick}
          icon={ChevronRight}
          size="s"
        >
          {nextPageLabel}
        </IconButton>
      </div>
      <span
        className={utilClasses.hideVisually}
        role="status"
        aria-live="polite"
      >
        {paginationAnnouncement}
      </span>
    </div>
  );
}
