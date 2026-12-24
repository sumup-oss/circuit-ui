/**
 * Copyright 2026, SumUp Ltd.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

'use client';

import { clsx } from '../../../../../../../styles/clsx.js';
import { utilClasses } from '../../../../../../../styles/utility.js';
import { DateInput } from '../../../../../../DateInput/index.js';
import type { I18nConfig } from '../../../../../../I18nContext/I18nContext.js';
import { compactRange } from '../Filter/range.js';
import type { DateRange } from '../Filter/types.js';

import classes from './DateFilter.module.css';
import type { FilterOptions } from '../../../../../types.js';

export interface DateFilterProps extends Partial<I18nConfig> {
  /**
   * The name of the filter, used as the label of the fieldset or single date
   * field.
   */
  label: string;
  /**
   * Visually hide the label, e.g. when the trigger button already names the
   * filter.
   */
  hideLabel?: boolean;
  /**
   * The applied date or range as ISO 8601 calendar dates (`YYYY-MM-DD`).
   * `undefined` means no date or range is set.
   */
  value?: DateRange | string;
  /**
   * Called with the date or range the user entered, or `undefined` when the
   * field(s) are empty.
   */
  onChange: (value: DateRange | string | undefined) => void;
  /**
   * Label for the start date field. Provide both `fromLabel` and `toLabel` to
   * display a date range filter instead of a single date field.
   */
  fromLabel?: string;
  /**
   * Label for the end date field. Provide both `fromLabel` and `toLabel` to
   * display a date range filter instead of a single date field.
   */
  toLabel?: string;
  /**
   * Optional minimum and maximum selectable dates in ISO-8601 format (`YYYY-MM-DD`).
   */
  range?: FilterOptions['dateRange'];
}

/**
 * Lets the user pick a single date, or a start and an end date when both
 * `fromLabel` and `toLabel` are provided. Each field offers a calendar, and
 * in range mode the dates are limited so that the range cannot end before it
 * starts.
 */
export function DateFilter({
  label,
  hideLabel,
  value,
  onChange,
  fromLabel,
  toLabel,
  range,
  ...props
}: DateFilterProps) {
  if (fromLabel && toLabel) {
    const dateRange = typeof value === 'object' ? value : undefined;

    return (
      <fieldset className={classes.base}>
        <legend
          className={clsx(
            classes.legend,
            hideLabel && utilClasses.hideVisually,
          )}
        >
          {label}
        </legend>
        <div className={classes.fields}>
          <DateInput
            {...props}
            size="s"
            label={fromLabel}
            value={dateRange?.from ?? ''}
            min={range?.min}
            max={dateRange?.to ?? range?.max}
            onChange={(event) =>
              onChange(
                compactRange({
                  ...dateRange,
                  from: event.target.value || undefined,
                }),
              )
            }
          />
          <DateInput
            {...props}
            size="s"
            label={toLabel}
            value={dateRange?.to ?? ''}
            min={dateRange?.from ?? range?.min}
            max={range?.max}
            onChange={(event) =>
              onChange(
                compactRange({
                  ...dateRange,
                  to: event.target.value || undefined,
                }),
              )
            }
          />
        </div>
      </fieldset>
    );
  }

  return (
    <DateInput
      {...props}
      size="s"
      label={label}
      hideLabel
      min={range?.min}
      max={range?.max}
      value={typeof value === 'string' ? value : ''}
      onChange={(event) => onChange(event.target.value || undefined)}
    />
  );
}
