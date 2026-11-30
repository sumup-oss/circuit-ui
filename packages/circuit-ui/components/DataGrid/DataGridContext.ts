'use client';

import { createContext, useContext } from 'react';

import { CircuitError } from '../../util/errors.js';

export type DataGridContextValue = {
  /**
   * The number of rows the grid is currently displaying.
   */
  count: number;
  /**
   * The id and label of every column of the grid, in order.
   */
  columns: { id: string; label: string }[];
  /**
   * The ids of the columns the grid is currently displaying, in order.
   */
  visibleColumnIds: string[];
  /**
   * Changes which columns the grid displays. The grid keeps the order of
   * its `columns`, and ignores unknown ids.
   */
  setVisibleColumnIds: (ids: string[]) => void;
};

export const DataGridContext = createContext<DataGridContextValue | null>(null);

/**
 * Gives the components rendered in the grid's slots, such as the pagination or the column picker,
 * access to the state of the grid they belong to. Throws when called outside
 * of the grid. `slot` is the name of the prop the component belongs to.
 */
export function useDataGridContext(
  component: string,
  slot: string,
): DataGridContextValue {
  const context = useContext(DataGridContext);

  if (!context) {
    throw new CircuitError(
      component,
      `The component must be rendered inside the DataGrid, as its \`${slot}\` slot.`,
    );
  }

  return context;
}
