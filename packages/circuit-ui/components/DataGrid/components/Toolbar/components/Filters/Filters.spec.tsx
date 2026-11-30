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

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  act,
  axe,
  render,
  screen,
  userEvent,
} from '../../../../../../util/test-utils.js';
import {
  multiSelectionType,
  numberType,
  textType,
} from '../../../../columns/index.js';
import type { Column } from '../../../../types.js';

import { Filters, type FiltersProps } from './Filters.js';

interface Member {
  name: string;
  status: string;
  age: number;
}

describe('Filters', () => {
  const columns: Column<Member>[] = [
    { id: 'name', label: 'Name', type: textType() },
    {
      id: 'status',
      label: 'Status',
      filter: true,
      type: multiSelectionType({
        options: [
          { label: 'Active', value: 'active' },
          { label: 'Cancelled', value: 'canceled' },
        ],
      }),
    },
    {
      id: 'age',
      label: 'Age',
      filter: true,
      filterConfig: { labels: { min: 'Older than', max: 'Younger than' } },
      type: numberType(),
    },
  ];

  const onFilter = vi.fn();

  const baseProps = {
    columns,
    activeFilters: {},
    searchQuery: '',
    filtersConfig: {
      onFilter,
      applyFilterLabel: 'Apply',
      clearFilterLabel: 'Clear',
      clearAllLabel: 'Clear all',
    },
  } satisfies FiltersProps<Member>;

  const searchBarConfig = {
    label: 'Search',
    onSearch: vi.fn(),
    clearLabel: 'Clear search',
  };

  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  describe('on desktop', () => {
    it('should render nothing without a filters config', () => {
      const { container } = render(
        <Filters {...baseProps} filtersConfig={undefined} />,
      );

      expect(container).toBeEmptyDOMElement();
    });

    it('should render a filter for every column that has a filter', () => {
      render(<Filters {...baseProps} />);

      expect(screen.getByRole('button', { name: 'Status' })).toBeVisible();
      expect(screen.getByRole('button', { name: 'Age' })).toBeVisible();
      expect(
        screen.queryByRole('button', { name: 'Name' }),
      ).not.toBeInTheDocument();
    });

    it('should show the value of the active filters', () => {
      render(
        <Filters
          {...baseProps}
          activeFilters={{ status: ['active'], age: { min: 18 } }}
        />,
      );

      expect(screen.getByRole('button', { name: 'Status (1)' })).toBeVisible();
      expect(screen.getByRole('button', { name: 'Age (≥ 18)' })).toBeVisible();
    });

    it('should disable the filters while loading', () => {
      render(
        <Filters
          {...baseProps}
          activeFilters={{ status: ['active'] }}
          isLoading
        />,
      );

      for (const name of ['Status (1)', 'Age', 'Clear all']) {
        expect(screen.getByRole('button', { name })).toHaveAttribute(
          'aria-disabled',
          'true',
        );
      }
    });

    it('should not show the clear all button without active filters', () => {
      render(<Filters {...baseProps} />);

      expect(
        screen.queryByRole('button', { name: 'Clear all' }),
      ).not.toBeInTheDocument();
    });

    it('should add a filter to the active filters', async () => {
      render(<Filters {...baseProps} activeFilters={{ age: { min: 18 } }} />);

      await userEvent.click(screen.getByRole('button', { name: 'Status' }));
      await userEvent.click(screen.getByRole('checkbox', { name: 'Active' }));
      await userEvent.click(screen.getByRole('button', { name: 'Apply' }));

      expect(onFilter).toHaveBeenCalledExactlyOnceWith({
        age: { min: 18 },
        status: ['active'],
      });
    });

    it('should remove a cleared filter and keep the other filters', async () => {
      render(
        <Filters
          {...baseProps}
          activeFilters={{ status: ['active'], age: { min: 18 } }}
        />,
      );

      await userEvent.click(screen.getByRole('button', { name: 'Status (1)' }));
      await userEvent.click(screen.getByRole('button', { name: 'Clear' }));

      expect(onFilter).toHaveBeenCalledExactlyOnceWith({ age: { min: 18 } });
    });

    it('should not mutate the active filters', async () => {
      const activeFilters = { status: ['active'] };
      render(<Filters {...baseProps} activeFilters={activeFilters} />);

      await userEvent.click(screen.getByRole('button', { name: 'Status (1)' }));
      await userEvent.click(screen.getByRole('button', { name: 'Clear' }));

      expect(activeFilters).toEqual({ status: ['active'] });
    });

    it('should remove all filters when clicking Clear all', async () => {
      render(
        <Filters
          {...baseProps}
          activeFilters={{ status: ['active'], age: { min: 18 } }}
        />,
      );

      await userEvent.click(screen.getByRole('button', { name: 'Clear all' }));

      expect(onFilter).toHaveBeenCalledExactlyOnceWith({});
    });

    describe('with a search bar', () => {
      it('should pass the search query when a filter changes', async () => {
        render(
          <Filters
            {...baseProps}
            searchBarConfig={searchBarConfig}
            searchQuery="foo"
          />,
        );

        await userEvent.click(screen.getByRole('button', { name: 'Status' }));
        await userEvent.click(screen.getByRole('checkbox', { name: 'Active' }));
        await userEvent.click(screen.getByRole('button', { name: 'Apply' }));

        expect(onFilter).toHaveBeenCalledExactlyOnceWith(
          { status: ['active'] },
          'foo',
        );
      });

      it('should pass the search query when clicking Clear all', async () => {
        render(
          <Filters
            {...baseProps}
            searchBarConfig={searchBarConfig}
            searchQuery="foo"
            activeFilters={{ status: ['active'] }}
          />,
        );

        await userEvent.click(
          screen.getByRole('button', { name: 'Clear all' }),
        );

        expect(onFilter).toHaveBeenCalledExactlyOnceWith({}, 'foo');
      });
    });
  });

  describe('on mobile', () => {
    it('should render a single trigger instead of the filters', () => {
      render(<Filters {...baseProps} isMobile />);

      expect(screen.getByRole('button', { name: 'Filters' })).toBeVisible();
      expect(
        screen.queryByRole('button', { name: 'Status' }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole('button', { name: 'Clear all' }),
      ).not.toBeInTheDocument();
    });

    it('should not render the trigger without a filters config', () => {
      render(<Filters {...baseProps} filtersConfig={undefined} isMobile />);

      expect(screen.queryByRole('button')).not.toBeInTheDocument();
    });

    it('should describe the number of active filters on the trigger', () => {
      render(
        <Filters
          {...baseProps}
          isMobile
          activeFilters={{ status: ['active'], age: { min: 18 } }}
        />,
      );

      expect(
        screen.getByRole('button', { name: 'Filters' }),
      ).toHaveAccessibleDescription('2 Filters');
    });

    it('should not describe the trigger without active filters', () => {
      render(<Filters {...baseProps} isMobile />);

      expect(
        screen.getByRole('button', { name: 'Filters' }),
      ).not.toHaveAccessibleDescription();
    });

    it('should disable the trigger while loading', () => {
      render(<Filters {...baseProps} isMobile isLoading />);

      expect(screen.getByRole('button', { name: 'Filters' })).toHaveAttribute(
        'aria-disabled',
        'true',
      );
    });

    it('should open the filter sheet when clicking the trigger', async () => {
      render(<Filters {...baseProps} isMobile />);

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

      await userEvent.click(screen.getByRole('button', { name: 'Filters' }));

      expect(screen.getByRole('dialog', { name: 'Filters' })).toBeVisible();
      expect(screen.getByRole('group', { name: 'Status' })).toBeVisible();
      expect(screen.getByRole('group', { name: 'Age' })).toBeVisible();
    });

    it('should apply the filters and close the sheet', async () => {
      render(
        <Filters
          {...baseProps}
          isMobile
          searchBarConfig={searchBarConfig}
          searchQuery="foo"
        />,
      );

      await userEvent.click(screen.getByRole('button', { name: 'Filters' }));
      await userEvent.click(screen.getByRole('checkbox', { name: 'Active' }));
      await userEvent.click(screen.getByRole('button', { name: 'Apply' }));
      act(() => {
        vi.runAllTimers();
      });

      expect(onFilter).toHaveBeenCalledExactlyOnceWith(
        { status: ['active'] },
        'foo',
      );
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('should close the sheet without applying the filters', async () => {
      render(<Filters {...baseProps} isMobile />);

      await userEvent.click(screen.getByRole('button', { name: 'Filters' }));
      await userEvent.click(screen.getByRole('checkbox', { name: 'Active' }));
      await userEvent.click(screen.getByRole('button', { name: 'Close' }));
      act(() => {
        vi.runAllTimers();
      });

      expect(onFilter).not.toHaveBeenCalled();
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  it('should have no accessibility violations', async () => {
    const { container } = render(
      <Filters {...baseProps} activeFilters={{ status: ['active'] }} />,
    );
    const actual = await axe(container);
    expect(actual).toHaveNoViolations();
  });

  it('should have no accessibility violations on mobile', async () => {
    const { container } = render(
      <Filters
        {...baseProps}
        isMobile
        activeFilters={{ status: ['active'] }}
      />,
    );
    const actual = await axe(container);
    expect(actual).toHaveNoViolations();
  });
});
