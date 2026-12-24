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

/**
 * A range of numbers. Both ends are optional and inclusive.
 */
export interface NumberRange {
  min?: number;
  max?: number;
}

/**
 * A range of ISO 8601 calendar dates (`YYYY-MM-DD`). Both ends are optional
 * and inclusive.
 */
export interface DateRange {
  from?: string;
  to?: string;
}

/**
 * The value of each kind of filter. An `undefined` value means the filter is
 * not active.
 */
interface FilterValueMap {
  multi: string[];
  number: NumberRange;
  percentage: NumberRange;
  currency: NumberRange;
  date: DateRange | string;
}

export type FilterKind = keyof FilterValueMap;

/**
 * The value of any filter. Its shape follows the kind of the filter.
 */
export type FilterValue = FilterValueMap[FilterKind];
export type FilterValues = Record<string, FilterValue | undefined>;

/**
 * The labels of the fields of the filters, to be translated by the parent.
 */
export type FilterLabels =
  | {
      /** Label of the minimum field of an amount filter. */
      min: string;
      /** Label of the maximum field of an amount filter. */
      max: string;
    }
  | {
      /** Label of the start date field of a date filter. */
      from: string;
      /** Label of the end date field of a date filter. */
      to: string;
    };
