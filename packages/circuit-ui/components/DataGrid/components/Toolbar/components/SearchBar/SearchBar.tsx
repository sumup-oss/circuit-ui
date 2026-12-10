import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
} from 'react';

import { SearchInput } from '../../../../../SearchInput/index.js';
import { clsx } from '../../../../../../styles/clsx.js';
import type { WithSearchBar } from '../../../../types.js';
import classes from './SearchBar.module.css';
import { useDataGridContext } from '../../../../DataGridContext.js';
import { debounce } from '../../../../../../util/helpers.js';

export interface SearchBarProps extends WithSearchBar {}

export const SearchBar = memo(function SearchBarComponent({
  searchBarConfig,
}: SearchBarProps) {
  const { label, onSearch, clearLabel, debounceDelay } = searchBarConfig ?? {};

  const { isMobile, isLoading, searchQuery, setSearchQuery } =
    useDataGridContext('DataGridSearchBar', 'searchBar');
  const [searchDraft, setSearchDraft] = useState(searchQuery);

  /*  // Keeps the debounced function stable, so that pending calls are neither
  // lost nor run with stale callbacks when the grid's state changes.
  const latest = useRef({ onSearch, setSearchQuery });
  latest.current = { onSearch, setSearchQuery };*/

  const debouncedOnSearch = useMemo(
    () =>
      debounce((query: string) => {
        /*  const {
          onSearch: onSearchLatest,
          setSearchQuery: setSearchQueryLatest,
        } = latest.current;*/
        onSearch?.(query, {});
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

    onSearch?.('', {});
    setSearchQuery('');
  }, [onSearch, setSearchQuery, debouncedOnSearch]);

  if (!label || !onSearch) {
    return null;
  }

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
