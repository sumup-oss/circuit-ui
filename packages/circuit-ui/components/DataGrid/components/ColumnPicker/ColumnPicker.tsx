import {
  type ChangeEvent,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { Popover } from '../../../Popover/Popover.js';
import { WeekView } from '@sumup-oss/icons';
import classes from './ColumnPicker.module.css';
import { CheckboxGroup } from '../../../CheckboxGroup/index.js';
import type { ColumnPickerConfig } from '../../types.js';
import { TriggerButton } from '../Toolbar/components/TriggerButton/TriggerButton.js';
import { useDataGridColumns } from '../../DataGridContext.js';
import { isStringArray } from '../../../../util/type-check.js';

export type DataGridColumnPickerProps = ColumnPickerConfig;

/**
 * The control of the DataGrid that allows users to choose which columns are
 * visible. Pass it to the grid's `columnPicker` slot. The selection is saved
 * in the session storage and restored when the grid mounts.
 */
export function DataGridColumnPicker({
  gridId,
  pickerLabel,
  triggerLabel,
}: DataGridColumnPickerProps) {
  const { columns, visibleColumnIds, setVisibleColumnIds } = useDataGridColumns(
    'DataGridColumnPicker',
    'columnPicker',
  );

  const [isOpen, setIsOpen] = useState(false);
  const storageKey = `cui-grid-${gridId}-visible-columns`;

  useEffect(() => {
    try {
      const storedColumns = sessionStorage.getItem(storageKey)?.split('|');
      if (!storedColumns) {
        return;
      }
      const isValid = isStringArray(storedColumns) && storedColumns.length > 0;
      const colsToUse = isValid
        ? columns.filter(({ id }) => storedColumns.includes(id))
        : columns;
      // for stale column ids that no longer apply,
      // clear up the session storage and default back to `columns`
      if (colsToUse.length === 0) {
        sessionStorage.removeItem(storageKey);
        setVisibleColumnIds(columns.map(({ id }) => id));
      } else {
        setVisibleColumnIds(colsToUse.map(({ id }) => id));
      }
    } catch {
      setVisibleColumnIds(columns.map(({ id }) => id));
    }
  }, [storageKey, setVisibleColumnIds, columns]);

  const options = useMemo(
    () =>
      columns.map(({ id, label }) => ({
        value: id,
        label,
        disabled: visibleColumnIds.length === 1 && visibleColumnIds[0] === id,
      })),
    [columns, visibleColumnIds],
  );

  const onColumnChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      const activeValues = new Set(visibleColumnIds);
      const { checked, value: inputValue } = event.target;
      if (checked) {
        activeValues.add(inputValue);
      } else {
        activeValues.delete(inputValue);
      }
      const newValue = Array.from(activeValues);
      setVisibleColumnIds(newValue);
      try {
        sessionStorage.setItem(storageKey, newValue.join('|'));
      } catch {
        // Ignore storage errors (e.g. disabled storage or quota exceeded)
      }
    },
    [visibleColumnIds, setVisibleColumnIds, storageKey],
  );

  return (
    <Popover
      isOpen={isOpen}
      onToggle={setIsOpen}
      hideCloseButton
      offset={8}
      placement="bottom-end"
      contentClassName={classes.picker}
      aria-label={pickerLabel}
      component={(props) => (
        <TriggerButton {...props} icon={WeekView}>
          {triggerLabel}
        </TriggerButton>
      )}
    >
      <CheckboxGroup
        label={pickerLabel}
        name="column-picker"
        value={visibleColumnIds}
        onChange={onColumnChange}
        options={options}
      />
    </Popover>
  );
}
