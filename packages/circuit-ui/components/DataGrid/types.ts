import type { ActionMenuItemProps } from '../ActionMenu/index.js';
import type { ReactNode } from 'react';
import type { CustomAction } from './components/DefaultComponents/QuickActions/QuickActions.js';
import type { ClickEvent } from '../../types/events.js';
import type {
  FilterLabels,
  FilterValues,
} from './components/Toolbar/components/Filters/Filter/types.js';
import type { TimestampProps } from '../Timestamp/index.js';
import type { ButtonProps } from '../Button/index.js';
import type { IllustrationProps } from '@sumup-oss/illustrations';
import type { Locale } from '../../util/i18n.js';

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
  /**
   * Slot for the control that allows users to choose which columns are
   * visible. Pass the `DataGridColumnPicker` component, which is only bundled
   * when you import it. When omitted, all columns are visible.
   */
  columnPicker?: ReactNode;
}

export type FiltersConfig = {
  /**
   * Callback fired when one of the filters changes
   * with an object containing the currently active filters.
   * If the grid is configured with a search bar, a second parameter
   * will contain the current search query.
   */
  onFilter: (value: FilterValues, query?: string) => void;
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
  /**
   * Presets the grid's filters on the first load.
   * Set it to the filters your initial data is filtered by, so that the grid
   * can tell empty results from an empty data set.
   */
  initialFilters?: FilterValues;
};

export interface WithFilters {
  /**
   * Slot for the filters. Pass the `DataGridFilters` component, which is only
   * bundled when you import it. Specific column filtering config is set on the
   * column definition level. When omitted, the grid has no filters.
   */
  filters?: ReactNode;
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
  /**
   * Presets the initially sorted column
   */
  initialSortValue?: SortValue;
};

export interface WithSorting {
  /**
   * Configures the sorting capability.
   * Specific column sorting config is set
   * on the column definition level.
   */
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
   * A callback fired when the main search bar query changes, after the
   * `debounceDelay`. If the grid has active filters, they are reset when
   * the search query changes or is cleared, and the (empty) filters
   * are passed as the second argument.
   */
  onSearch: (query: string, filters?: FilterValues) => void;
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
  /**
   * Slot for the search bar. Pass the `DataGridSearch` component, which is
   * only bundled when you import it. When omitted, the grid has no search bar.
   */
  searchBar?: ReactNode;
}

type PaginationConfigBase = {
  /**
   * The currently displayed page
   */
  currentPage: number;
  /**
   * The number of rows per page
   * @default 10
   */
  pageSize?: number;
  /**
   * Label for the selector of page size options
   */
  pageSizeLabel: string;
  /**
   * Label for the next page button
   */
  nextPageLabel: string;
  /**
   * Label for the previous page button
   */
  previousPageLabel: string;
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
   * Callback fired when the page size parameter changes
   */
  onPageSizeChange: (size: number) => void;
};

export type PaginationConfig = PaginationConfigBase &
  (
    | {
        /**
         * The total number of pages. If the page count is unknown, set to
         * `'unknown'` and provide `unknownPageTotalLabel`.
         */
        totalPages: 'unknown';
        /**
         * Label for unknown page count.
         */
        unknownPageTotalLabel: string;
      }
    | {
        /**
         * The total number of pages. If the page count is unknown, set to
         * `'unknown'` and provide `unknownPageTotalLabel`.
         */
        totalPages: number;
        unknownPageTotalLabel?: never;
      }
  );

export interface WithPagination {
  /**
   * Slot for the pagination controls. Pass the `DataGridPagination`
   * component, which is only bundled when you import it.
   * When omitted, the grid is not paginated.
   */
  pagination?: ReactNode;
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
  /**
   * Customise what is displayed when the grid has no rows.
   */
  noDataConfig: StateScreenConfig;
}

export interface WithNoResultsConfig {
  /**
   * Customise what is displayed when search returns no results.
   * Required when the grid uses the search or filtering features.
   */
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
   * if a `render()` function is provided, `getValue()` will not be used.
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
    /**
     * Labels the filters might need to render.
     * When filtering a column of type `number`, provide `min` and `max` labels.
     * When filtering a column of type `date`, provide `from` and `to` labels.
     */
    labels: FilterLabels;
  };
  /**
   * Whether users can sort the data by this column.
   * Requires `sortConfig` on the grid.
   */
  sortable?: boolean;
  /**
   * Marks the corresponding cells as a row headers.
   */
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
  /**
   * A configuration object that maps the columns by their
   * IDs to the corresponding slot in a cell of the responsive view.
   */
  slots: MobileSlots;
  /**
   * Callback fired when a cell is clicked.
   */
  onClick?: (event: ClickEvent, item: P) => void;
  /**
   * Actions to perform on a given cell.
   * Use it to combine row actions and quick actions in the responsive view.
   */
  menu?: {
    /**
     * Label of the trailing menu button
     */
    label: string;
    /**
     * An accessible description of the menu button.
     * The function should return a descriptive label that identifies the current row,
     * for example : "More actions for user Jane Doe"
     */
    labelDescription: (value: P) => string;
    /**
     * The actions to be displayed in the menu.
     */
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
  /**
   * Actions to be displayed inside an action menu.
   * Make this the last column of the grid.
   */
  actions:
    | CustomActionMenuActions<P>[]
    | ((value: P) => CustomActionMenuActions<P>[]);
  /**
   * Label for the button that opens the action menu.
   */
  label: string;
  /**
   * An accessible description of the action.
   * The function should return a descriptive label that identifies the current row,
   * for example : "Actions for user Jane Doe"
   */
  labelDescription: (value: P) => string;
};

/**
 * Defines a column that displays a set of actions to enable users to perform various operations directly from the table rows.
 * It can accommodate up to four actions, any additional actions should be made available by defining a `row-actions` column.
 *
 */
type QuickActions<P> = {
  name: 'quick-actions';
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
   * @param value: the matched option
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

/**
 * Defined a column whose value is one of a predefined set, defined by the `options` array.
 * When the column has filtering, the `options` property is used to render a single choice filter with this array.
 * Options are an array of label-value objects, or any other array with defined `getOptionLabel` and `getOptionValue` that maps it to this type.
 */
type SingleSelection = SingleSelectionBase &
  (SelectionStringOptions | SelectionUnknownOptions);

/**
 * Defined a column whose value is one or mode of a predefined set, defined by the `options` array.
 * When the column has filtering, the `options` property is used to render a multiple choice filter with this array.
 * Options are an array of label-value objects, or any other array with defined `getOptionLabel` and `getOptionValue` that maps it to this type.
 */
type MultiSelection = MultiSelectionBase &
  (SelectionStringOptions | SelectionUnknownOptions);

export type Option = { label: string; value: string | number };
type Options = Option[];

/**
 * The data that describes a column type: its name and its options. This is
 * what filters, sorting and layout code read. It carries no rendering code.
 */
export type ColumnTypeConfig<P> =
  | { name: 'text' }
  | {
      name: 'boolean';
      /**
       * Boolean values are display as checked/X icons by default.
       * The accessibleLabel function is required to compute an accessible label for the icons.
       */
      accessibleLabel: (value: boolean) => string;
    }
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

/**
 * The context a column type receives to render a cell.
 */
type CellContext<P> = {
  /**
   * The data of the row the cell belongs to.
   */
  data: P;
  /**
   * The value of the cell, read with the column's `getValue` function
   * or from the row's property with the column's id.
   */
  value: BasicType;
  /**
   * The locale used to format the value.
   */
  locale: Locale;
  /**
   * An identifier of the cell that is unique across the grid.
   */
  uniqueId: string;
};

type WithFormat<P> = {
  /**
   * Renders the cell's content. Provided by the column type's factory function,
   * so that its code is only bundled when the column type is used.
   * It receives nil values as well and decides how to render them.
   */
  format: (cell: CellContext<P>) => ReactNode;
};

/**
 * Describes how a column's cells are rendered. Created with one of the column
 * type functions, such as `textType()`, `dateType()` or `customType()`.
 */
export type ColumnType<P> = ColumnTypeConfig<P> & WithFormat<P>;

/**
 * A column without the code that renders its cells. Features that only read a
 * column's configuration, such as filters, accept this type so that they don't
 * depend on the column types' rendering code.
 */
export type ColumnConfig<P> = Omit<Column<P>, 'type'> & {
  type: ColumnTypeConfig<P>;
};

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown
  ? Omit<T, K>
  : never;

/**
 * The options a column type function accepts: the column type without its
 * name and its `format` function.
 */
export type ColumnTypeOptions<
  P,
  Name extends ColumnTypeConfig<P>['name'],
> = DistributiveOmit<Extract<ColumnTypeConfig<P>, { name: Name }>, 'name'>;

/**
 * The column type returned by a column type function.
 */
export type ColumnTypeOf<P, Name extends ColumnTypeConfig<P>['name']> = Extract<
  ColumnType<P>,
  { name: Name }
>;

export type CustomActionMenuActions<P> = Omit<
  ActionMenuItemProps,
  'aria-description' | 'children' | 'onClick'
> & {
  onClick: (event: ClickEvent, value: P) => void;
  children: string;
  /**
   * Required description to be announced by screen readers
   * with details about the current row to ensure accessibility.
   * For example, an action with the "Edit details" label should be announced as
   * "Edit details for Jane Doe" for screen reader users.
   */
  'aria-description': (value: P) => string;
};
