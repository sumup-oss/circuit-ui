import { Fragment, type ReactNode } from 'react';
import type { Locale } from '../../util/i18n.js';
import { CircuitError } from '../../util/errors.js';
import { isNil } from '../../util/type-check.js';
import type { BasicType, Column, ColumnType, MobileSlots } from './types.js';

/**
 * Renders the content of a cell according to its column type.
 *
 * The rendering code lives in the column type itself (see `./columns`), so
 * that this module doesn't import the code of column types that aren't used.
 */
export function formatCell<P>(
  type: ColumnType<P>,
  data: P,
  value: BasicType,
  locale: Locale,
  uniqueId: string,
): ReactNode {
  if (typeof type.format !== 'function') {
    throw new CircuitError(
      'DataGrid',
      `Column type \`${type.name}\` has no \`format\` function. Create the column type with its function, such as \`textType()\` or \`dateType()\`.`,
    );
  }

  return type.format({ data, value, locale, uniqueId });
}

export function getListItemFragmentContent<P>(
  columns: Column<P>[],
  data: P,
  locale: Locale,
  mobileConfig: MobileSlots,
  uniqueId: string,
) {
  const result: Record<string, ReactNode> = {};
  const columnMap = columns.reduce<Record<string, Column<P>>>((prev, col) => {
    prev[col.id] = col;
    return prev;
  }, {});
  (Object.keys(mobileConfig) as Array<keyof MobileSlots>).forEach((key) => {
    const colKey = mobileConfig[key];
    if (colKey) {
      const dataElements = colKey.split(';');
      if (dataElements.length === 1) {
        const column = columnMap[dataElements[0]];
        if (column) {
          const { type, getValue } = column;
          const value = getValue
            ? getValue(data)
            : (data[dataElements[0] as keyof P] as BasicType);
          result[key] = formatCell(type, data, value, locale, uniqueId);
        }
      }

      if (dataElements.length > 1) {
        result[key] = intersperseWithDot(
          dataElements
            .map((element) => {
              const column = columnMap[element];
              if (column) {
                const { type, getValue } = column;
                const value = getValue
                  ? getValue(data)
                  : (data[element as keyof P] as BasicType);
                return formatCell(type, data, value, locale, uniqueId);
              }
              return null;
            })
            .filter(Boolean),
          dataElements,
        );
      }
    }
  });

  return result as {
    leadingComponent?: ReactNode;
    label: ReactNode;
    details?: ReactNode;
    trailingDetails?: ReactNode;
    trailingLabel?: ReactNode;
  };
}

function intersperseWithDot(elements: ReactNode[], ids: string[]) {
  return (
    <div style={{ display: 'inline-flex' }}>
      {elements.map((el, i) => (
        <Fragment key={ids[i]}>
          {i > 0 && !isNil(el) && <>&nbsp;&middot;&nbsp;</>}
          {el}
        </Fragment>
      ))}
    </div>
  );
}

export function getAllFocusableElements(parent: HTMLElement | null) {
  if (!parent) {
    return [];
  }

  return parent.querySelectorAll(
    'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"]):not([disabled]), details:not([disabled]), summary:not(:disabled)',
  );
}

export function getGridStorageKey(gridId: string) {
  return `cui-grid-${gridId}-visible-columns`;
}
