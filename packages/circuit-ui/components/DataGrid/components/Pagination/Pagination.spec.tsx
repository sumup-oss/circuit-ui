import { beforeEach, describe, expect, it, vi } from 'vitest';

import { axe, render, screen, userEvent } from '../../../../util/test-utils.js';

import { DataGridContext } from '../../DataGridContext.js';
import {
  DataGridPagination,
  type DataGridPaginationProps,
} from './Pagination.js';
import { CircuitError } from '../../../../util/errors.js';

declare const process: {
  env: { NODE_ENV: string };
};

const onPageChange = vi.fn();
const onPageSizeChange = vi.fn();

const defaultProps = {
  currentPage: 2,
  pageSize: 10,
  pageSizeLabel: 'Items per page',
  nextPageLabel: 'Next page',
  previousPageLabel: 'Previous page',
  totalPages: 5,
  onPageChange,
  onPageSizeChange,
} satisfies DataGridPaginationProps;

const Pagination = ({
  count = 10,
  ...props
}: DataGridPaginationProps & { count?: number }) => (
  <DataGridContext.Provider
    value={{
      count,
      columns: [],
      visibleColumnIds: [],
      setVisibleColumnIds: vi.fn(),
    }}
  >
    <DataGridPagination {...props} />
  </DataGridContext.Provider>
);

describe('DataGridPagination', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should render nothing when the grid has no rows', () => {
    const { container } = render(<Pagination {...defaultProps} count={0} />);

    expect(container).toBeEmptyDOMElement();
  });

  it('should throw an error when rendered outside the grid', () => {
    const expectedError = new CircuitError(
      'DataGridPagination',
      'The component must be rendered inside the DataGrid, as its `pagination` slot.',
    );

    expect(() => render(<DataGridPagination {...defaultProps} />)).toThrow(
      expectedError,
    );
  });

  it('should announce the number of rows of the grid', () => {
    render(<Pagination {...defaultProps} count={3} />);

    expect(screen.getByText('3 items - page 2 of 5')).toBeInTheDocument();
  });

  it('should render the items per page selector', () => {
    render(<Pagination {...defaultProps} />);

    const select = screen.getByRole('combobox', {
      name: defaultProps.pageSizeLabel,
    });

    expect(select).toBeVisible();
    expect(select).toHaveValue(String(defaultProps.pageSize));
    expect(
      screen.getByText(defaultProps.pageSizeLabel, { selector: 'p' }),
    ).toBeVisible();
  });

  it('should render the default page size options', () => {
    render(<Pagination {...defaultProps} />);

    expect(screen.getByRole('option', { name: '10' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: '25' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: '50' })).toBeInTheDocument();
  });

  it('should render custom page size options', () => {
    const options = [
      { label: '5', value: 5 },
      { label: '15', value: 15 },
    ];
    render(<Pagination {...defaultProps} pageSize={5} options={options} />);
    expect(screen.getAllByRole('option')).toHaveLength(options.length);
    expect(screen.getByRole('option', { name: '5' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: '15' })).toBeInTheDocument();
  });

  it('should announce pagination information', () => {
    render(<Pagination {...defaultProps} />);
    expect(screen.getByText('10 items - page 2 of 5')).toHaveAttribute(
      'role',
      'status',
    );
  });

  it("should throw an error if pageSize isn't one of the options", () => {
    process.env.NODE_ENV = 'development';
    const expectedError = new CircuitError(
      'DataGrid Pagination',
      'The `pageSize` value must be one of the provided options`',
    );

    expect(() => render(<Pagination {...defaultProps} pageSize={5} />)).toThrow(
      expectedError,
    );
    process.env.NODE_ENV = 'test';
  });

  it('should render the current page and total', () => {
    render(<Pagination {...defaultProps} />);

    expect(screen.getByText('2 of 5')).toBeVisible();
  });

  it('should render with unknown page total', () => {
    render(
      <Pagination
        {...defaultProps}
        totalPages="unknown"
        unknownPageTotalLabel="Unknown"
      />,
    );

    expect(screen.getByText('2 of Unknown')).toBeVisible();
  });

  it('should throw an error if totalPages is unknown and unknownPageTotalLabel is not provided', () => {
    process.env.NODE_ENV = 'development';
    const expectedError = new CircuitError(
      'DataGrid Pagination',
      'The `unknownPageTotalLabel` value must be provided when the total number of pages is unknown.',
    );

    expect(() =>
      // @ts-expect-error Testing runtime guard when unknownPageTotalLabel is omitted
      render(<Pagination {...defaultProps} totalPages="unknown" />),
    ).toThrow(expectedError);
    process.env.NODE_ENV = 'test';
  });

  it('should disable the previous button on the first page', async () => {
    render(<Pagination {...defaultProps} currentPage={1} />);

    const previousButton = screen.getByRole('button', {
      name: defaultProps.previousPageLabel,
    });

    expect(previousButton).toHaveAttribute('aria-disabled', 'true');

    await userEvent.click(previousButton);

    expect(onPageChange).not.toHaveBeenCalled();
  });

  it('should disable the next button on the last page', async () => {
    render(
      <Pagination {...defaultProps} currentPage={defaultProps.totalPages} />,
    );

    const nextButton = screen.getByRole('button', {
      name: defaultProps.nextPageLabel,
    });

    expect(nextButton).toHaveAttribute('aria-disabled', 'true');

    await userEvent.click(nextButton);

    expect(onPageChange).not.toHaveBeenCalled();
  });

  it('should go to the previous page', async () => {
    render(<Pagination {...defaultProps} />);

    await userEvent.click(
      screen.getByRole('button', { name: defaultProps.previousPageLabel }),
    );

    expect(onPageChange).toHaveBeenCalledTimes(1);
    expect(onPageChange).toHaveBeenCalledWith(defaultProps.currentPage - 1);
  });

  it('should go to the next page', async () => {
    render(<Pagination {...defaultProps} />);

    await userEvent.click(
      screen.getByRole('button', { name: defaultProps.nextPageLabel }),
    );

    expect(onPageChange).toHaveBeenCalledTimes(1);
    expect(onPageChange).toHaveBeenCalledWith(defaultProps.currentPage + 1);
  });

  it('should update the page size and reset to the first page', async () => {
    render(<Pagination {...defaultProps} />);

    await userEvent.selectOptions(
      screen.getByRole('combobox', { name: defaultProps.pageSizeLabel }),
      '25',
    );

    expect(onPageSizeChange).toHaveBeenCalledTimes(1);
    expect(onPageSizeChange).toHaveBeenCalledWith(25);
  });

  it('should meet accessibility guidelines', async () => {
    const { container } = render(<Pagination {...defaultProps} />);

    const actual = await axe(container);

    expect(actual).toHaveNoViolations();
  });
});
