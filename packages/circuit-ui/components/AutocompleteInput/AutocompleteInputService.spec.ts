/**
 * Copyright 2025, SumUp Ltd.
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

import { describe, expect, it } from 'vitest';

import {
  getOptionByValue,
  isGroup,
  shouldShowNewOption,
  updateMultipleSelectionValue,
} from './AutocompleteInputService.js';

describe('AutocompleteService', () => {
  describe('getOptionByValue', () => {
    it('returns an object for given value', () => {
      const options = [{ value: 'test', label: 'Test' }];
      expect(getOptionByValue(options, 'test')).toBe(options[0]);
    });

    it('returns object with the search text if no matching option was found', () => {
      const options = [{ value: 'test', label: 'Test' }];
      expect(getOptionByValue(options, 'unknown')).toStrictEqual({
        value: 'unknown',
        label: 'unknown',
      });
    });
  });

  describe('shouldShowNewOption', () => {
    it('returns true if the search text does not match any option', () => {
      expect(shouldShowNewOption(['luna'], 'mochi', true)).toBe(true);
    });

    it('returns false if the search text matches an option', () => {
      expect(shouldShowNewOption(['luna'], ' Luna ', true)).toBe(false);
    });

    it('returns false if the search text is empty', () => {
      expect(shouldShowNewOption(['luna'], '', true)).toBe(false);
    });

    it('returns false if new items are not allowed', () => {
      expect(shouldShowNewOption(['luna'], 'mochi', false)).toBe(false);
    });
  });

  describe('isGroup', () => {
    it('returns true for a group of options', () => {
      const group = {
        label: 'Group',
        options: [{ value: '1', label: 'One' }],
      };
      expect(isGroup(group)).toBe(true);
    });

    it('returns false for single option', () => {
      const option = { value: '1', label: 'One' };
      expect(isGroup(option)).toBe(false);
    });
  });
  describe('updateMultipleSelectionValue', () => {
    it("should add a new value to the current selection if it's not already selected", () => {
      const currentValue = [{ value: '1', label: 'One' }];
      const newValue = { value: '2', label: 'Two' };
      const updatedValue = updateMultipleSelectionValue(currentValue, newValue);
      expect(updatedValue).toEqual([
        { value: '1', label: 'One' },
        { value: '2', label: 'Two' },
      ]);
    });

    it("should remove a value from the current selection if it's already selected", () => {
      const currentValue = [
        { value: '1', label: 'One' },
        { value: '2', label: 'Two' },
      ];
      const newValue = { value: '2', label: 'Two' };
      const updatedValue = updateMultipleSelectionValue(currentValue, newValue);
      expect(updatedValue).toEqual([{ value: '1', label: 'One' }]);
    });
  });
});
