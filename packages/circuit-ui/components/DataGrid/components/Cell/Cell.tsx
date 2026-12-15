import {
  type FocusEventHandler,
  memo,
  type TdHTMLAttributes,
  type ThHTMLAttributes,
  useCallback,
  useEffect,
  useRef,
} from 'react';
import classes from './Cell.module.css';
import { clsx } from '../../../../styles/clsx.js';
import { getAllFocusableElements } from '../../DataGridService.js';

export interface CellProps
  extends TdHTMLAttributes<HTMLTableCellElement>,
    ThHTMLAttributes<HTMLTableCellElement> {
  as?: 'td' | 'th';
}

export const Cell = memo(
  ({ as: Element = 'td', className, ...props }: CellProps) => {
    const ref = useRef<HTMLTableCellElement>(null);

    useEffect(() => {
      const tabIndex = ref.current?.contains(document.activeElement)
        ? '0'
        : '-1';
      getAllFocusableElements(ref.current).forEach((element) => {
        element.setAttribute('tabindex', tabIndex);
      });
    }, []);

    const onCellFocused = useCallback(() => {
      const focusableElements = getAllFocusableElements(ref.current);

      focusableElements.forEach((element) => {
        element.setAttribute('tabindex', '0');
      });
    }, []);

    const onCellBlurred: FocusEventHandler = useCallback((event) => {
      // ignore if the event originated from within the cell
      if (event.currentTarget.contains(event.relatedTarget)) {
        return;
      }
      const focusableElements = getAllFocusableElements(ref.current);
      focusableElements.forEach((element) => {
        element.setAttribute('tabindex', '-1');
      });
    }, []);

    return (
      <Element
        ref={ref}
        role="gridcell"
        onFocus={onCellFocused}
        onBlur={onCellBlurred}
        className={clsx(classes.base, className)}
        {...props}
      />
    );
  },
);
