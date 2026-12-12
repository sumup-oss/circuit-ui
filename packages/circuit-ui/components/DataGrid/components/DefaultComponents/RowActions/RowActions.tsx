import { memo, useMemo, useState } from 'react';
import { ActionMenu } from '../../../../ActionMenu/index.js';
import { More } from '@sumup-oss/icons';
import { RowActionButton } from './RowActionButton/RowActionButton.js';
import type { CustomActionMenuActions } from '../../../types.js';
import type { ClickEvent } from '../../../../../types/events.js';

const RowActionsComponent = <P,>({
  label,
  labelDescription,
  data,
  actions: rowActions,
}: {
  actions:
    | CustomActionMenuActions<P>[]
    | ((value: P) => CustomActionMenuActions<P>[]);

  label: string;
  labelDescription: (value: P) => string;
  data: P;
}) => {
  const [open, setOpen] = useState(false);
  const actions =
    rowActions instanceof Function ? rowActions(data) : rowActions;
  const accessibleActions = useMemo(
    () =>
      actions.map((action) => {
        const { 'aria-description': description, onClick, ...other } = action;
        const customOnClick = (event: ClickEvent) => onClick?.(event, data);
        return {
          ...other,
          onClick: customOnClick,
          'aria-description': description(data),
        };
      }),
    [actions, data],
  );

  if (accessibleActions.length === 0) {
    return null;
  }

  return (
    <ActionMenu
      isOpen={open}
      offset={4}
      placement="bottom-end"
      fallbackPlacements={['top-end']}
      onToggle={setOpen}
      actions={accessibleActions}
      component={(btnProps) => (
        <RowActionButton
          {...btnProps}
          tabIndex={-1}
          aria-description={labelDescription(data)}
          icon={More}
        >
          {label}
        </RowActionButton>
      )}
    />
  );
};

export const RowActions = memo(
  RowActionsComponent,
) as typeof RowActionsComponent;
