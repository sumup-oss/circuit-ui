import {
  type HTMLAttributes,
  lazy,
  memo,
  Suspense,
  useCallback,
  useMemo,
  useRef,
} from 'react';
import { ListItem } from '../../../ListItem/index.js';
import { Cell } from '../Cell/Cell.js';
import classes from './MobileRow.module.css';
import type { Column, MobileConfig } from '../../types.js';
import { getListItemFragmentContent } from '../../DataGridService.js';
import type { Locale } from '../../../../util/i18n.js';
import { isEnter, isSpacebar } from '../../../../util/key-codes.js';
import type { ClickEvent } from '../../../../types/events.js';
import { clsx } from '../../../../styles/clsx.js';
import type { RowActions as RowActionsType } from '../DefaultComponents/RowActions/RowActions.js';

const RowActions = lazy(() =>
  import('../DefaultComponents/RowActions/RowActions.js').then((module) => ({
    default: module.RowActions,
  })),
) as unknown as typeof RowActionsType;

type MobileRowProps<P> = HTMLAttributes<HTMLTableRowElement> & {
  rowIndex: number;
  mobileConfig: MobileConfig<P>;
  columns: Column<P>[];
  formattingLocale: Locale;
  data: P;
  rowId: string;
};

const MobileRowComponent = <P,>({
  rowIndex,
  mobileConfig,
  columns,
  formattingLocale,
  rowId,
  data,
  ...props
}: MobileRowProps<P>) => {
  const cellData = useMemo(
    () =>
      getListItemFragmentContent(
        columns,
        data,
        formattingLocale,
        mobileConfig.slots,
        rowId,
      ),
    [columns, data, formattingLocale, mobileConfig.slots, rowId],
  );

  const menuRef = useRef<HTMLDivElement>(null);

  const handleKeydown = useCallback(
    (event: React.KeyboardEvent<HTMLTableCellElement>) => {
      if (menuRef.current?.contains(event.target as Node)) {
        return;
      }
      if (isEnter(event) || isSpacebar(event)) {
        event.preventDefault();
        mobileConfig.onClick?.(event, data);
      }
    },
    [mobileConfig.onClick, data],
  );

  const handleOnClick = useCallback(
    (event: ClickEvent) => {
      if (menuRef.current?.contains(event.target as Node)) {
        return;
      }
      mobileConfig.onClick?.(event, data);
    },
    [mobileConfig.onClick, data],
  );

  return (
    <tr {...props}>
      <Cell
        tabIndex={-1}
        role="gridcell"
        data-x={0}
        data-y={rowIndex}
        className={clsx(
          classes.cell,
          mobileConfig.onClick && classes.clickable,
        )}
        onKeyDown={mobileConfig.onClick ? handleKeydown : undefined}
        onClick={mobileConfig.onClick ? handleOnClick : undefined}
      >
        <ListItem className={classes.item} {...cellData} />
        {mobileConfig.menu && mobileConfig.menu.actions.length > 0 && (
          <div className={classes.menu} ref={menuRef}>
            <Suspense fallback={null}>
              <RowActions
                data={data}
                label={mobileConfig.menu.label}
                labelDescription={mobileConfig.menu.labelDescription}
                actions={mobileConfig.menu.actions}
              />
            </Suspense>
          </div>
        )}
      </Cell>
    </tr>
  );
};

export const MobileRow = memo(MobileRowComponent) as typeof MobileRowComponent;
