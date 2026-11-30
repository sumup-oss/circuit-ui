import { describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';

import { render, screen } from '../../util/test-utils.js';
import { CircuitError } from '../../util/errors.js';

import {
  formatCell,
  getAllFocusableElements,
  getListItemFragmentContent,
} from './DataGridService.js';
import type { MobileSlots } from './types.js';
import { members, columns } from './fixtures.js';

const member = members[0];

describe('DataGridService', () => {
  describe('formatCell', () => {
    const locale = 'en-US';
    const uniqueId = 'row-0';

    it('should delegate to the format function of the column type', () => {
      const format = vi.fn(() => 'formatted');

      const result = formatCell(
        { name: 'number', format },
        member,
        42,
        locale,
        uniqueId,
      );

      expect(result).toBe('formatted');
      expect(format).toHaveBeenCalledWith({
        data: member,
        value: 42,
        locale,
        uniqueId,
      });
    });

    it('should pass nil values to the format function of the column type', () => {
      const format = vi.fn(() => 'formatted');

      const result = formatCell(
        { name: 'number', format },
        member,
        undefined,
        locale,
        uniqueId,
      );

      expect(result).toBe('formatted');
      expect(format).toHaveBeenCalledWith({
        data: member,
        value: undefined,
        locale,
        uniqueId,
      });
    });

    it('should throw CircuitError for a column type without a format function', () => {
      const expectedError = new CircuitError(
        'DataGrid',
        'Column type `date` has no `format` function. Create the column type with its function, such as `textType()` or `dateType()`.',
      );

      expect(() =>
        formatCell(
          // @ts-expect-error
          { name: 'date' },
          member,
          '2020-01-01T00:00+01:00[Europe/Berlin]',
          locale,
          uniqueId,
        ),
      ).toThrow(expectedError);
    });
  });

  describe('getListItemFragmentContent', () => {
    const locale = 'en-US';
    const uniqueId = 'row-0';

    function renderFragment(content: ReactNode) {
      return render(<div data-testid="fragment">{content}</div>);
    }

    it('should map a single column id to the corresponding fragment key', () => {
      const mobileConfig: MobileSlots = {
        label: 'full_name',
      };

      const actual = getListItemFragmentContent(
        columns,
        member,
        locale,
        mobileConfig,
        uniqueId,
      );

      expect(actual.label).toBe('Elena Martínez');
    });

    it('should join multiple column values with a middot separator', () => {
      const mobileConfig: MobileSlots = {
        label: 'full_name',
        details: 'age;status',
      };

      const actual = getListItemFragmentContent(
        columns,
        member,
        locale,
        mobileConfig,
        uniqueId,
      );

      renderFragment(actual.details);
      expect(screen.getByTestId('fragment')).toHaveTextContent('30 · Active');
    });

    it('should populate all configured fragment keys', () => {
      const mobileConfig: MobileSlots = {
        leadingComponent: 'status',
        label: 'full_name',
        details: 'age',
        trailingDetails: 'status',
        trailingLabel: 'subscriptionPrice',
      };

      const actual = getListItemFragmentContent(
        columns,
        member,
        locale,
        mobileConfig,
        uniqueId,
      );

      expect(actual.leadingComponent).toBe('Active');
      expect(actual.label).toBe('Elena Martínez');
      expect(actual.details).toBe('30');
      expect(actual.trailingDetails).toBe('Active');
      renderFragment(actual.trailingLabel);
      expect(screen.getByTestId('fragment')).toHaveTextContent(/\$39\.99|€39/);
    });

    it('should skip falsy mobile config values', () => {
      const mobileConfig: MobileSlots = {
        label: 'full_name',
        details: undefined,
        trailingLabel: '',
      };

      const actual = getListItemFragmentContent(
        columns,
        member,
        locale,
        mobileConfig,
        uniqueId,
      );

      expect(actual).toEqual({ label: 'Elena Martínez' });
    });

    it('should omit a key when the referenced column does not exist', () => {
      const mobileConfig: MobileSlots = {
        label: 'missing_column',
      };

      const actual = getListItemFragmentContent(
        columns,
        member,
        locale,
        mobileConfig,
        uniqueId,
      );

      expect(actual).toEqual({});
    });

    it('should ignore missing columns when joining multiple values', () => {
      const mobileConfig: MobileSlots = {
        label: 'full_name',
        details: 'age;missing_column;status',
      };

      const actual = getListItemFragmentContent(
        columns,
        member,
        locale,
        mobileConfig,
        uniqueId,
      );

      renderFragment(actual.details);
      expect(screen.getByTestId('fragment')).toHaveTextContent('30 · Active');
    });
  });

  describe('getAllFocusableElements', () => {
    function tagNames(elements: ArrayLike<Element>) {
      return Array.from(elements, (element) => element.tagName);
    }

    it('should return an empty array when the parent is null', () => {
      expect(getAllFocusableElements(null)).toEqual([]);
    });

    it('should return an empty list when the parent has no focusable descendants', () => {
      render(
        <div data-testid="parent">
          <span>Name</span>
          <p>Details</p>
        </div>,
      );

      expect(
        getAllFocusableElements(screen.getByTestId('parent')),
      ).toHaveLength(0);
    });

    it('should not include the parent element', () => {
      render(
        <button type="button" data-testid="parent">
          Save
        </button>,
      );

      expect(
        getAllFocusableElements(screen.getByTestId('parent')),
      ).toHaveLength(0);
    });

    it('should return focusable descendants', () => {
      render(
        <div data-testid="parent">
          <div>
            <button type="button">Save</button>
            <button type="button" tabIndex={-1}>
              Secondary
            </button>
          </div>
          <a href="/members">Members</a>
          <input aria-label="Name" />
          <select aria-label="Status">
            <option value="active">Active</option>
          </select>
          <textarea aria-label="Notes" />
          <div role="button" tabIndex={0}>
            Custom
          </div>
          <details>
            <summary>More</summary>
          </details>
        </div>,
      );

      expect(
        tagNames(getAllFocusableElements(screen.getByTestId('parent'))),
      ).toEqual([
        'BUTTON',
        'BUTTON',
        'A',
        'INPUT',
        'SELECT',
        'TEXTAREA',
        'DIV',
        'DETAILS',
        'SUMMARY',
      ]);
    });

    it('should exclude disabled controls, anchors without href, and tabindex -1', () => {
      render(
        <div data-testid="parent">
          <button type="button" disabled>
            Save
          </button>
          {/* biome-ignore lint/a11y/useValidAnchor: a missing href is the case under test */}
          <a>Members</a>
          <input aria-label="Name" disabled />
          <select aria-label="Status" disabled>
            <option value="active">Active</option>
          </select>
          <textarea aria-label="Notes" disabled />
          <div role="button" tabIndex={-1}>
            Skipped
          </div>
          <div role="button" tabIndex={0}>
            Custom
          </div>
          <details>
            <summary>More</summary>
          </details>
        </div>,
      );

      const parent = screen.getByTestId('parent');
      parent.querySelector('details')?.setAttribute('disabled', '');
      parent.querySelector('[tabindex="0"]')?.setAttribute('disabled', '');

      expect(tagNames(getAllFocusableElements(parent))).toEqual(['SUMMARY']);
    });
  });
});
