/**
 * Copyright 2026, SumUp Ltd.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  act,
  axe,
  fireEvent,
  render,
  screen,
} from '../../../../../../util/test-utils.js';
import {
  DataGridProvider,
  type DataGridProviderProps,
} from '../../../../DataGridContext.js';
import { columns } from '../../../../fixtures.js';

import { DataGridSearch, type DataGridSearchProps } from './SearchBar.js';

describe('DataGridSearch', () => {
  const onSearch = vi.fn();

  const baseProps: DataGridSearchProps = {
    label: 'Search',
    clearLabel: 'Clear search',
    onSearch,
  };

  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  async function settle() {
    await act(async () => {
      await Promise.resolve();
    });
  }

  function renderSearchBar(
    props: Partial<DataGridSearchProps> = {},
    context: Partial<DataGridProviderProps> = {},
  ) {
    return render(
      <DataGridProvider columns={columns} count={10} {...context}>
        <DataGridSearch {...baseProps} {...props} />
      </DataGridProvider>,
    );
  }

  async function renderSearchBarWithTimers(
    props: Partial<DataGridSearchProps> = {},
    context: Partial<DataGridProviderProps> = {},
  ) {
    vi.useFakeTimers();
    const view = renderSearchBar(props, context);
    await act(async () => {
      await vi.runAllTimersAsync();
    });
    return view;
  }

  function changeSearch(value: string) {
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search' }), {
      target: { value },
    });
  }

  it('should render the search input with the given label', () => {
    renderSearchBar();

    const input = screen.getByRole('searchbox', { name: 'Search' });
    expect(input).toBeVisible();
    expect(input).toHaveAttribute('placeholder', 'Search');
  });

  it('should apply initialSearchQuery and call onSearch once on mount', async () => {
    const { rerender } = renderSearchBar({ initialSearchQuery: 'jane' });

    expect(screen.getByRole('searchbox', { name: 'Search' })).toHaveValue(
      'jane',
    );
    expect(onSearch).toHaveBeenCalledExactlyOnceWith('jane', {});

    rerender(
      <DataGridProvider columns={columns} count={10}>
        <DataGridSearch {...baseProps} initialSearchQuery="john" />
      </DataGridProvider>,
    );

    expect(onSearch).toHaveBeenCalledTimes(1);
    await settle();
  });

  it('should reflect the search query from DataGridProvider', async () => {
    renderSearchBar({}, { initialSearchQuery: 'alice' });

    expect(screen.getByRole('searchbox', { name: 'Search' })).toHaveValue(
      'alice',
    );
    await settle();
  });

  it('should be disabled while loading when there is no search query', () => {
    renderSearchBar({}, { isLoading: true });

    expect(screen.getByRole('searchbox', { name: 'Search' })).toBeDisabled();
  });

  it('should not be disabled while loading when there is an active search query', async () => {
    renderSearchBar({}, { isLoading: true, initialSearchQuery: 'jane' });

    expect(
      screen.getByRole('searchbox', { name: 'Search' }),
    ).not.toBeDisabled();
    await settle();
  });

  describe('debouncing', () => {
    it('should update the input value immediately', async () => {
      await renderSearchBarWithTimers({ debounceDelay: 300 });

      changeSearch('ja');

      expect(screen.getByRole('searchbox', { name: 'Search' })).toHaveValue(
        'ja',
      );
      expect(onSearch).not.toHaveBeenCalled();
      await settle();
    });

    it('should call onSearch after the debounce delay', async () => {
      await renderSearchBarWithTimers({ debounceDelay: 300 });

      changeSearch('ja');

      act(() => {
        vi.advanceTimersByTime(299);
      });
      expect(onSearch).not.toHaveBeenCalled();

      act(() => {
        vi.advanceTimersByTime(1);
      });
      expect(onSearch).toHaveBeenCalledExactlyOnceWith('ja', {});
      await settle();
    });

    it('should call onSearch immediately when no debounce delay is set', async () => {
      await renderSearchBarWithTimers({ debounceDelay: undefined });

      changeSearch('ja');

      act(() => {
        vi.advanceTimersByTime(0);
      });

      expect(onSearch).toHaveBeenCalledExactlyOnceWith('ja', {});
      await settle();
    });

    it('should call onSearch once with the latest query on rapid input', async () => {
      await renderSearchBarWithTimers({ debounceDelay: 300 });

      changeSearch('j');
      act(() => {
        vi.advanceTimersByTime(200);
      });

      changeSearch('jane');
      act(() => {
        vi.advanceTimersByTime(300);
      });

      expect(onSearch).toHaveBeenCalledExactlyOnceWith('jane', {});
      await settle();
    });

    it('should cancel a pending search when unmounting', async () => {
      const { unmount } = await renderSearchBarWithTimers({
        debounceDelay: 300,
      });

      changeSearch('pending');
      unmount();

      act(() => {
        vi.advanceTimersByTime(300);
      });

      expect(onSearch).not.toHaveBeenCalled();
    });

    it('should clear the search immediately and cancel any pending search', async () => {
      await renderSearchBarWithTimers(
        { debounceDelay: 300 },
        { initialSearchQuery: 'foo' },
      );

      changeSearch('pending');
      fireEvent.click(screen.getByRole('button', { name: 'Clear search' }));

      expect(onSearch).toHaveBeenCalledExactlyOnceWith('', {});
      expect(screen.getByRole('searchbox', { name: 'Search' })).toHaveValue('');

      act(() => {
        vi.advanceTimersByTime(300);
      });

      expect(onSearch).toHaveBeenCalledTimes(1);
    });
  });

  it('should have no accessibility violations', async () => {
    const { container } = renderSearchBar();
    const actual = await axe(container);
    expect(actual).toHaveNoViolations();
  });

  it('should have no accessibility violations on mobile', async () => {
    const { container } = renderSearchBar({}, { isMobile: true });
    const actual = await axe(container);
    expect(actual).toHaveNoViolations();
  });
});
