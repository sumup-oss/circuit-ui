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

export type PaginationProps = PaginationConfig & {
  isLoading?: boolean;
  count: number;
};

export function Pagination({
  currentPage = 1,
  itemsPerPage = 10,
  itemsPerPageLabel,
  nextPageLabel,
  previousPageLabel,
  unknownPageTotalLabel,
  onPageChange,
  onItemsPerPageChange,
  totalPages,
  options,
  isLoading,
  count,
}: PaginationProps) {
  const { of, items, page } = useTranslations({}, translations);
  const isMobile = useMedia('(max-width: 767px)', true);
  const isValueInOptions = (options ?? DEFAULT_OPTIONS).some(
    (option) => option.value === itemsPerPage,
  );

  if (
    process.env.NODE_ENV !== 'production' &&
    process.env.NODE_ENV !== 'test' &&
    !isMobile &&
    !isValueInOptions
  ) {
    throw new CircuitError(
      'DataGrid Pagination',
      'The `itemsPerPage` value must be one of the provided options`',
    );
  }

  if (
    process.env.NODE_ENV !== 'production' &&
    process.env.NODE_ENV !== 'test' &&
    totalPages === -1 &&
    !unknownPageTotalLabel
  ) {
    throw new CircuitError(
      'DataGrid Pagination',
      'The `unknownPageTotalLabel` value must provided when total number of pages is known',
    );
  }

  const onNextPageClick = () => {
    onPageChange(currentPage + 1);
  };

  const onPreviousPageClick = () => {
    onPageChange(currentPage - 1);
  };

  const onChange = (event: ChangeEvent<HTMLSelectElement>) => {
    onItemsPerPageChange(Number(event.target.value));
  };

  const paginationAnnouncement = `${count} ${items} - ${page} ${currentPage} ${of} ${totalPages < 0 ? unknownPageTotalLabel : totalPages}`;

  return (
    <div className={classes.base}>
      <div className={classes.controls}>
        <Select
          label={itemsPerPageLabel}
          size="s"
          disabled={isLoading}
          hideLabel
          onChange={onChange}
          options={options ?? DEFAULT_OPTIONS}
          value={
            isValueInOptions
              ? itemsPerPage
              : (options ?? DEFAULT_OPTIONS)[0].value
          }
        />
        <Body aria-hidden size="s">
          {itemsPerPageLabel}
        </Body>
      </div>
      <div className={classes.controls}>
        <Body size="s" color="subtle">
          {currentPage} {of}{' '}
          {totalPages < 0 ? unknownPageTotalLabel : totalPages}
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
