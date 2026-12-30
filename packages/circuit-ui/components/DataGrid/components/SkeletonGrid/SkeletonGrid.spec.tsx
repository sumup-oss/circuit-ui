import { describe, expect, it } from 'vitest';

import { axe, render, screen } from '../../../../util/test-utils.js';

import { SkeletonGrid, type SkeletonGridProps } from './SkeletonGrid.js';
import { columns, type Member } from '../../fixtures.js';

const defaultProps = {
  pageSize: 3,
  columns,
  gridId: 'foo',
} satisfies SkeletonGridProps<Member>;

describe('SkeletonGrid', () => {
  it('should render a row for each item and a cell for each column', () => {
    render(<SkeletonGrid {...defaultProps} />);

    expect(screen.getAllByRole('row')).toHaveLength(defaultProps.pageSize);
    expect(screen.getAllByRole('cell')).toHaveLength(
      defaultProps.pageSize * defaultProps.columns.length,
    );
  });

  it('should meet accessibility guidelines', async () => {
    const { container } = render(<SkeletonGrid {...defaultProps} />);
    const actual = await axe(container);
    expect(actual).toHaveNoViolations();
  });
});
