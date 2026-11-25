import type { ActionMenuItemProps } from '../ActionMenu/index.js';
import type { ReactNode } from 'react';
import type { CustomAction } from './components/DefaultComponents/QuickActions/QuickActions.js';
import type { ClickEvent } from '../../types/events.js';
import type { FilterLabels } from './components/Toolbar/components/Filters/Filter/types.js';
import type { FilterValues } from './components/Toolbar/components/Filters/FilterSheet/index.js';
import type { TimestampProps } from '../Timestamp/index.js';
import type { ButtonProps } from '../Button/index.js';
import type { IllustrationProps } from '@sumup-oss/illustrations';

export type ColumnPickerConfig = {
  /**
   * A unique identifier to the grid
   * used to save the visibility settings in the session storage
   */
  gridId: string;
  /**
   * Label for the column picker trigger button
   */
  triggerLabel: string;
  /**
   * Label for the column selection popover
   */
  pickerLabel: string;
};
export interface WithColumnPicker {
  columnPickerConfig?: ColumnPickerConfig;
}

export type FiltersConfig = {
  /**
   * Callback fired when one of the filters changes
   * with an object containing the currently active filters.
   * If the grid is configured with a search bar, a second parameter
   * will contain the current search query.
   */
  onFilter: (value: FilterValues, query?: string) => void;
  initialFilters?: FilterValues;
  /**
   * A Label for the action of applying a given filter
   */
  applyFilterLabel: string;
  /**
   * A Label for the action of clearing a given filter
   */
  clearFilterLabel: string;
  /**
   * A label for the action of clearing all filters
   */
  clearAllLabel: string;
};

export interface WithFilters {
  filtersConfig?: FiltersConfig;
}

export type SortDirection = 'ascending' | 'descending';

export type SortValue = {
  /**
   * The id of the column the data is sorted by.
   */
  columnId: string;
  /**
   * The direction the data is sorted in.
   */
  direction: SortDirection;
};

type SortLabels = Record<SortDirection, string>;

export type SortConfig = {
  /**
   * Callback fired when the user changes the sorting, with the column and
   * direction to sort by, or `undefined` when the sorting is cleared.
   * The grid does not sort the data, sort it according to the value.
   */
  onSort: (sort?: SortValue) => void;
  /**
   * Announced with the current sorting to assistive technology. Also the
   * label of the sort button and the title of the sort sheet in the
   * responsive view.
   */
  title: string;
  /**
   * Labels for the sort directions, such as "Ascending" and "Descending".
   * They apply to every sortable column.
   */
  sortLabels: SortLabels;
  initialSortValue?: SortValue;
};

export interface WithSorting {
  sortConfig?: SortConfig;
}

export type MobileSortConfig = {
  /**
   * Description shown under the title of the sort sheet
   */
  description?: string;
  /**
   * Label for the group of sortable columns in the sort sheet
   */
  parametersLabel: string;
  /**
   * Label for the group of sort directions in the sort sheet
   */
  orderLabel: string;
  /**
   * Label for the button that applies the sorting
   */
  applyLabel: string;
  /**
   * Label for the button that clears the sorting
   */
  clearLabel: string;
};

export type SearchBarConfig = {
  /**
   * Label for the search bar
   */
  label: string;
  /**
   * A callback fired when the main search bar query changes.
   * If the grid has active filters, they will be reset when
   * the search query changes or is cleared.
   */
  onSearch: (query: string) => void;
  /**
   * Visually hidden text label on the clear button for screen readers.
   * Crucial for accessibility.
   */
  clearLabel: string;
  /**
   *  Presets the search box with a given search term.
   */
  initialSearchQuery?: string;
  /**
   * Sets a debounce delay to invoking the `onSearch` callback
   * @default 0
   */
  debounceDelay?: number;
};

export interface WithSearchBar {
  searchBarConfig?: SearchBarConfig;
}

export interface PaginationConfig {
  /**
   * The currently displayed page
   */
  currentPage: number;
  /**
   * The number of rows per page
   * @default 10
   */
  itemsPerPage?: number;
  /**
   * Label for the selector of items per page
   */
  itemsPerPageLabel: string;
  /**
   * Label for the next page button
   */
  nextPageLabel: string;
  /**
   * Label for the previous page button
   */
  previousPageLabel: string;
  /**
   * Label for unknown page count.
   */
  unknownPageTotalLabel?: string;
  /**
   * The total number of pages. If the page count is unknow, set to -1
   * to display unknownPageTotalLabel instead
   */
  totalPages: number;
  /**
   * Options of the selector of items per page
   * @default 10 - 25 - 50 options
   */
  options?: { label: string; value: number }[];
  /**
   * Callback fired when the page number changes
   * Fired when next/previous page buttons are clicked
   */
  onPageChange: (page: number) => void;
  /**
   * Callback fired when the itemsPerPage parameter changes
   */
  onItemsPerPageChange: (size: number) => void;
}

export interface WithPagination {
  /**
   * Configuration properties for pagination
   */
  pagination?: PaginationConfig;
}
export type StateScreenConfig =
  | {
      /**
       * Title to display when no data is available
       */
      title: string;
      /**
       * A short description to help users
       */
      description?: string;
      /**
       * An optional action to perform
       * when users encounter this screen
       */
      action?: ButtonProps;
      /**
       * Choose one of the illustrations from https://circuit.sumup.com/?path=/docs/features-illustrations--docs
       * @default `empty-state-1` for empty state, `empty-state-3` for empty search results
       */
      illustration?: IllustrationProps['name'];
      customScreen?: never;
    }
  | {
      title?: never;
      description?: never;
      illustration?: never;
      action?: never;
      /**
       * A custom view to display when no data is available
       */
      customScreen: ReactNode;
    };

export interface WithNoDataConfig {
  noDataConfig: StateScreenConfig;
}

export interface WithNoResultsConfig {
  noResultsConfig?: StateScreenConfig;
}

export type BasicType =
  | string
  | string[]
  | number
  | number[]
  | boolean
  | undefined;

export type Column<P> = {
  /**
   * Unique identifier for the column.
   */
  id: string;
  /**
   * Label for the column header.
   */
  label: string;
  /**
   * the type of data the column contains.
   */
  type: ColumnType<P>;
  /**
   * Sets a fixed width to the column, expressed in pixels
   */
  width?: number;
  /**
   * Custom function to retrieve the value for the cell from the data object.
   * if a render function is provided, `getValue()` will not be used.
   */
  getValue?: (row: P) => BasicType;
  /**
   * Whether to display a filter for this column.
   * Depending on the column type, the filter may be a text input, a dropdown with single or multi selection, or a date range.
   */
  filter?: boolean;
  /**
   * Additional configuration for the filter
   */
  filterConfig?: {
    labels: FilterLabels;
  };
  /**
   * Whether users can sort the data by this column.
   * Requires `sortConfig` on the grid.
   */
  sortable?: boolean;
  isRowHeader?: boolean;
};

export type MobileSlots = {
  leadingComponent?: string;
  label: string;
  details?: string;
  trailingDetails?: string;
  trailingLabel?: string;
};

export type MobileConfig<P> = {
  slots: MobileSlots;
  onClick?: (event: ClickEvent, item: P) => void;
  menu?: {
    label: string;
    labelDescription: (value: P) => string;
    actions:
      | CustomActionMenuActions<P>[]
      | ((value: P) => CustomActionMenuActions<P>[]);
  };
  /**
   * Labels for the sort sheet. Required to sort in the responsive view
   * when the grid has a `sortConfig`.
   */
  sort?: MobileSortConfig;
};

type RowActions<P> = {
  name: 'row-actions';
  actions:
    | CustomActionMenuActions<P>[]
    | ((value: P) => CustomActionMenuActions<P>[]);
  label: string;
  labelDescription: (value: P) => string;
};

type QuickActions<P> = {
  name: 'quick-actions';
  /**
   * IconButton actions that are inlined in the cell.
   * Limit the number of actions to 4
   */
  actions: CustomAction<P>[] | ((value: P) => CustomAction<P>[]);
};

type SingleSelectionBase = {
  name: 'singleSelection';
  render?: (value: Option) => ReactNode;
};

type MultiSelectionBase = {
  name: 'multiSelection';
  /**
   * Custom renders the selected options.
   * @param value: the row data
   * @param key: a unique React key prop that should be added to the resulting ReactNode
   * @returns ReactNode
   */
  render?: (value: Option, key: string) => ReactNode;
};

type SelectionStringOptions = {
  options: Options;
  getOptionLabel?: never;
  getOptionValue?: never;
};

type SelectionUnknownOptions = {
  options: any[];
  getOptionLabel: (option: any) => string;
  getOptionValue: (option: any) => string;
};

/**
 * A column of type 'date' renders a Circuit UI Timestamp component.
 * The provided value must be a datetime in the [ISO-8601](https://en.wikipedia.org/wiki/ISO_8601)
 * format (`YYYY-MM-DDThh:mm:ss.sss[time-zone-id]`). Must include an
 * [IANA time zone identifier](https://en.wikipedia.org/wiki/List_of_tz_database_time_zones)
 * in brackets.
 */
type Date = {
  name: 'date';
} & Pick<TimestampProps, 'formatStyle' | 'includeTime' | 'variant'>;

type SingleSelection = SingleSelectionBase &
  (SelectionStringOptions | SelectionUnknownOptions);
type MultiSelection = MultiSelectionBase &
  (SelectionStringOptions | SelectionUnknownOptions);

export type Option = { label: string; value: string | number };
type Options = Option[];

export type ColumnType<P> =
  | { name: 'text' }
  | { name: 'boolean'; accessibleLabel: (value: boolean) => string }
  | {
      name: 'number';
      /**
       * Formatting options for the number column as per the [Intl.NumberFormatOptions interface](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/NumberFormat/NumberFormat#options).
       */
      formattingOptions?: Intl.NumberFormatOptions;
    }
  | Date
  | SingleSelection
  | MultiSelection
  | RowActions<P>
  | QuickActions<P>
  | {
      name: 'custom';
      render?: (value: P) => ReactNode;
    };

type CustomActionMenuActions<P> = Omit<
  ActionMenuItemProps,
  'aria-description' | 'children' | 'onClick'
> & {
  onClick: (event: ClickEvent, value: P) => void;
  children: string;
  /**
   * Required description to be announced by screen readers
   * with details about the current row to ensure accessibility.
   * For example, an action with the "Edit details" label should be announced
   * "Edit details for Jane Doe" for screen reader users.
   */
  'aria-description': (value: P) => string;
};
