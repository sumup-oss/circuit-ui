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
import { debounce } from '../../../../../../util/helpers.js';

export interface SearchBarProps extends WithSearchBar {
  searchQuery: string;
  isMobile?: boolean;
  isLoading?: boolean;
}

export const SearchBar = memo(function SearchBarComponent({
  searchBarConfig,
  searchQuery,
  isMobile,
  isLoading,
}: SearchBarProps) {
  const { label, onSearch, clearLabel, debounceDelay } = searchBarConfig ?? {};
  const [searchDraft, setSearchDraft] = useState(searchQuery);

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
