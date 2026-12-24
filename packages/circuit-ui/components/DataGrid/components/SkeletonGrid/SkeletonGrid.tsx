import { memo } from 'react';

import { Skeleton, SkeletonContainer } from '../../../Skeleton/index.js';

import classes from './SkeletonGrid.module.css';
import { clsx } from '../../../../styles/clsx.js';
import type { ColumnConfig } from '../../types.js';

export interface SkeletonGridProps<P> {
  /**
   * The number of skeleton rows to render.
   */
  pageSize: number;
  /**
   * The columns of the grid. A skeleton cell is rendered for each corresponding cell.
   */
  columns: ColumnConfig<P>[];
  gridId: string;
  isMobileView?: boolean;
}

const SkeletonGridComponent = <P,>({
  pageSize,
  columns,
  gridId,
  isMobileView,
}: SkeletonGridProps<P>) => (
  <>
    {Array.from({ length: pageSize }, (_row, rowIndex) => (
      <tr
        data-testid="skeleton-row"
        key={`${gridId}-skeleton-row-${rowIndex}`}
        className={classes.row}
      >
        {isMobileView ? (
          <td className={classes['mobile-cell']}>
            <SkeletonContainer isLoading className={classes.container}>
              <div className={classes.labels}>
                <Skeleton className={classes.title}>
                  <span />
                </Skeleton>
                <Skeleton className={classes.subtitle}>
                  <span />
                </Skeleton>
              </div>

              <Skeleton className={classes.trailing}>
                <span />
              </Skeleton>
            </SkeletonContainer>
          </td>
        ) : (
          columns.map(({ id, type: { name: type } }, cellIndex) => (
            <td
              key={`${gridId}-skeleton-row-${rowIndex}-cell-${cellIndex}`}
              className={classes.cell}
              style={{
                width: `var(--${id}-col-width)`,
              }}
            >
              <div
                className={clsx(
                  (type === 'row-actions' || type === 'quick-actions') &&
                    classes['align-right'],
                )}
              >
                <SkeletonContainer isLoading>
                  {type === 'quick-actions' ? (
                    <div className={classes['quick-actions']}>
                      <Skeleton className={classes.circle}>
                        <span />
                      </Skeleton>
                      <Skeleton className={classes.circle}>
                        <span />
                      </Skeleton>
                      <Skeleton className={classes.circle}>
                        <span />
                      </Skeleton>
                    </div>
                  ) : (
                    <Skeleton
                      className={clsx(
                        type === 'row-actions' ? classes.circle : classes.bar,
                      )}
                    >
                      <span />
                    </Skeleton>
                  )}
                </SkeletonContainer>
              </div>
            </td>
          ))
        )}
      </tr>
    ))}
  </>
);

export const SkeletonGrid = memo(
  SkeletonGridComponent,
) as typeof SkeletonGridComponent;
