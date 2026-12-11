import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
} from 'react';

import { SearchInput } from '../../../../../SearchInput/index.js';
import { clsx } from '../../../../../../styles/clsx.js';
import type { SearchBarConfig } from '../../../../types.js';
import classes from './SearchBar.module.css';
import { useDataGridContext } from '../../../../DataGridContext.js';
import { debounce } from '../../../../../../util/helpers.js';

export type DataGridSearchProps = SearchBarConfig;

/**
 * The search bar of the DataGrid. Pass it to the grid's `searchBar` slot.
 */
export const DataGridSearch = memo(function SearchBar({
  label,
  onSearch,
  clearLabel,
  debounceDelay,
  initialSearchQuery,
}: DataGridSearchProps) {
  const { isMobile, isLoading, searchQuery, setSearchQuery } =
    useDataGridContext('DataGridSearch', 'searchBar');
  const [searchDraft, setSearchDraft] = useState(
    initialSearchQuery ?? searchQuery,
  );
  const hasSetInitialSearch = useRef(false);

  useEffect(() => {
    if (hasSetInitialSearch.current) {
      return;
    }
    if (initialSearchQuery) {
      setSearchQuery(initialSearchQuery);
      onSearch(initialSearchQuery, {});
      hasSetInitialSearch.current = true;
    }
  }, [initialSearchQuery, onSearch, setSearchQuery]);

  const debouncedOnSearch = useMemo(
    () =>
      debounce((query: string) => {
        onSearch(query, {});
        setSearchQuery(query);
      }, debounceDelay ?? 0),
    [onSearch, setSearchQuery, debounceDelay],
  );

  useEffect(
    () => () => {
      debouncedOnSearch?.cancel();
    },
    [debouncedOnSearch],
  );

  useEffect(() => {
    setSearchDraft(searchQuery);
  }, [searchQuery]);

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

    onSearch('', {});
    setSearchQuery('');
  }, [onSearch, setSearchQuery, debouncedOnSearch]);

  return (
    <SearchInput
      label={label}
      disabled={!searchQuery && isLoading}
      hideLabel
      placeholder={label}
      size="s"
      onChange={onChange}
      className={clsx(classes.base, isMobile && classes.mobile)}
      clearLabel={clearLabel}
      value={searchDraft}
      onClear={onClear}
    />
  );
});
