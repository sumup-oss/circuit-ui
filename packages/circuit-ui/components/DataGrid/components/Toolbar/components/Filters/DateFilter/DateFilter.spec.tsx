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

import { describe, expect, it, vi } from 'vitest';

import {
  axe,
  render,
  screen,
  userEvent,
  within,
} from '../../../../../../../util/test-utils.js';

import { DateFilter } from './DateFilter.js';

describe('DateFilter', () => {
  describe('As a single field', () => {
    const singleDateProps = {
      label: 'Date',
      onChange: vi.fn(),
      locale: 'en-US',
    } as const;

    it('should render a single date field named with the label', () => {
      render(<DateFilter {...singleDateProps} />);

      expect(screen.getByRole('group', { name: 'Date' })).toBeInTheDocument();
      expect(
        screen.queryByRole('group', { name: 'From' }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole('group', { name: 'To' }),
      ).not.toBeInTheDocument();
    });

    it('should render a single date field when only one of fromLabel or toLabel is provided', () => {
      render(<DateFilter {...singleDateProps} fromLabel="From" />);

      expect(screen.getByRole('group', { name: 'Date' })).toBeInTheDocument();
      expect(
        screen.queryByRole('group', { name: 'From' }),
      ).not.toBeInTheDocument();
    });

    it('should show the date value', () => {
      render(<DateFilter {...singleDateProps} value="2026-09-05" />);

      const field = within(screen.getByRole('group', { name: 'Date' }));

      expect(field.getByLabelText('Year')).toHaveValue('2026');
      expect(field.getByLabelText('Month')).toHaveValue('9');
      expect(field.getByLabelText('Day')).toHaveValue('5');
    });

    it('should call onChange with the date string when entering a full date', async () => {
      const onChange = vi.fn();
      render(<DateFilter {...singleDateProps} onChange={onChange} />);
      const field = within(screen.getByRole('group', { name: 'Date' }));

      await userEvent.type(field.getByLabelText('Year'), '2026');
      await userEvent.type(field.getByLabelText('Month'), '9');
      await userEvent.type(field.getByLabelText('Day'), '05');

      expect(onChange).toHaveBeenLastCalledWith('2026-09-05');
    });

    it('should call onChange with undefined when the date is cleared', async () => {
      const onChange = vi.fn();
      render(
        <DateFilter
          {...singleDateProps}
          value="2026-09-05"
          onChange={onChange}
        />,
      );

      await userEvent.click(
        screen.getByRole('button', { name: /change date/i }),
      );
      await userEvent.click(screen.getByRole('button', { name: 'Clear date' }));

      expect(onChange).toHaveBeenLastCalledWith(undefined);
    });

    it('should restrict selectable dates to the configured range', async () => {
      render(
        <DateFilter
          {...singleDateProps}
          value="2026-09-10"
          range={{ min: '2026-09-05', max: '2026-09-15' }}
        />,
      );

      await userEvent.click(
        screen.getByRole('button', { name: /change date/i }),
      );

      expect(screen.getByRole('button', { name: '4' })).toHaveAttribute(
        'aria-disabled',
        'true',
      );
      expect(screen.getByRole('button', { name: '10' })).not.toHaveAttribute(
        'aria-disabled',
        'true',
      );
      expect(screen.getByRole('button', { name: '16' })).toHaveAttribute(
        'aria-disabled',
        'true',
      );
    });

    it('should have no accessibility violations', async () => {
      const { container } = render(<DateFilter {...singleDateProps} />);
      const actual = await axe(container);
      expect(actual).toHaveNoViolations();
    });
  });

  describe('As a date range', () => {
    const dateRangeProps = {
      label: 'Date range',
      fromLabel: 'From',
      toLabel: 'To',
      onChange: vi.fn(),
      locale: 'en-US',
    } as const;

    it('should name the group with the label', () => {
      render(<DateFilter {...dateRangeProps} />);

      expect(
        screen.getByRole('group', { name: 'Date range' }),
      ).toBeInTheDocument();
    });

    it('should render a from and a to field', () => {
      render(<DateFilter {...dateRangeProps} />);

      expect(screen.getByRole('group', { name: 'From' })).toBeInTheDocument();
      expect(screen.getByRole('group', { name: 'To' })).toBeInTheDocument();
    });

    it('should show the dates of the range', () => {
      render(
        <DateFilter
          {...dateRangeProps}
          value={{ from: '2026-09-05', to: '2026-10-12' }}
        />,
      );

      const from = within(screen.getByRole('group', { name: 'From' }));
      const to = within(screen.getByRole('group', { name: 'To' }));

      expect(from.getByLabelText('Year')).toHaveValue('2026');
      expect(from.getByLabelText('Month')).toHaveValue('9');
      expect(from.getByLabelText('Day')).toHaveValue('5');
      expect(to.getByLabelText('Month')).toHaveValue('10');
      expect(to.getByLabelText('Day')).toHaveValue('12');
      expect(to.getByLabelText('Year')).toHaveValue('2026');
    });

    it('should call onChange with the start date when entering a full date', async () => {
      const onChange = vi.fn();
      render(<DateFilter {...dateRangeProps} onChange={onChange} />);
      const from = within(screen.getByRole('group', { name: 'From' }));

      await userEvent.type(from.getByLabelText('Year'), '2026');
      await userEvent.type(from.getByLabelText('Month'), '9');
      await userEvent.type(from.getByLabelText('Day'), '05');

      expect(onChange).toHaveBeenLastCalledWith({ from: '2026-09-05' });
    });

    it('should keep the end date when changing the start date', async () => {
      const onChange = vi.fn();
      render(
        <DateFilter
          {...dateRangeProps}
          value={{ to: '2026-10-12' }}
          onChange={onChange}
        />,
      );
      const from = within(screen.getByRole('group', { name: 'From' }));

      await userEvent.type(from.getByLabelText('Year'), '2026');
      await userEvent.type(from.getByLabelText('Month'), '9');
      await userEvent.type(from.getByLabelText('Day'), '05');

      expect(onChange).toHaveBeenLastCalledWith({
        from: '2026-09-05',
        to: '2026-10-12',
      });
    });

    it('should call onChange with the end date when entering a full date', async () => {
      const onChange = vi.fn();
      render(<DateFilter {...dateRangeProps} onChange={onChange} />);
      const to = within(screen.getByRole('group', { name: 'To' }));

      await userEvent.type(to.getByLabelText('Year'), '2026');
      await userEvent.type(to.getByLabelText('Month'), '10');
      await userEvent.type(to.getByLabelText('Day'), '12');

      expect(onChange).toHaveBeenLastCalledWith({ to: '2026-10-12' });
    });

    it('should keep the start date when changing the end date', async () => {
      const onChange = vi.fn();
      render(
        <DateFilter
          {...dateRangeProps}
          value={{ from: '2026-09-05' }}
          onChange={onChange}
        />,
      );
      const to = within(screen.getByRole('group', { name: 'To' }));

      await userEvent.type(to.getByLabelText('Year'), '2026');
      await userEvent.type(to.getByLabelText('Month'), '10');
      await userEvent.type(to.getByLabelText('Day'), '12');

      expect(onChange).toHaveBeenLastCalledWith({
        from: '2026-09-05',
        to: '2026-10-12',
      });
    });

    it('should call onChange with undefined when the last date is cleared', async () => {
      const onChange = vi.fn();
      render(
        <DateFilter
          {...dateRangeProps}
          value={{ from: '2026-09-05' }}
          onChange={onChange}
        />,
      );

      await userEvent.click(
        screen.getAllByRole('button', { name: /change date/i })[0],
      );
      await userEvent.click(screen.getByRole('button', { name: 'Clear date' }));

      expect(onChange).toHaveBeenLastCalledWith(undefined);
    });

    it('should keep the start date when the end date is cleared', async () => {
      const onChange = vi.fn();
      render(
        <DateFilter
          {...dateRangeProps}
          value={{ from: '2026-09-05', to: '2026-10-12' }}
          onChange={onChange}
        />,
      );

      await userEvent.click(
        screen.getAllByRole('button', { name: /change date/i })[1],
      );
      await userEvent.click(screen.getByRole('button', { name: 'Clear date' }));

      expect(onChange).toHaveBeenLastCalledWith({ from: '2026-09-05' });
    });

    it('should not offer start dates after the end date', async () => {
      render(
        <DateFilter
          {...dateRangeProps}
          value={{ from: '2026-09-05', to: '2026-09-10' }}
        />,
      );

      await userEvent.click(
        screen.getAllByRole('button', { name: /change date/i })[0],
      );

      expect(screen.getByRole('button', { name: '7' })).not.toHaveAttribute(
        'aria-disabled',
        'true',
      );
      expect(screen.getByRole('button', { name: '15' })).toHaveAttribute(
        'aria-disabled',
        'true',
      );
    });

    it('should not offer end dates before the start date', async () => {
      render(
        <DateFilter
          {...dateRangeProps}
          value={{ from: '2026-09-10', to: '2026-09-20' }}
        />,
      );

      await userEvent.click(
        screen.getAllByRole('button', { name: /change date/i })[1],
      );

      expect(screen.getByRole('button', { name: '15' })).not.toHaveAttribute(
        'aria-disabled',
        'true',
      );
      expect(screen.getByRole('button', { name: '7' })).toHaveAttribute(
        'aria-disabled',
        'true',
      );
    });

    it('should restrict start and end dates to the configured range', async () => {
      render(
        <DateFilter
          {...dateRangeProps}
          value={{ from: '2026-09-10', to: '2026-09-15' }}
          range={{ min: '2026-09-05', max: '2026-09-20' }}
        />,
      );

      await userEvent.click(
        screen.getAllByRole('button', { name: /change date/i })[0],
      );

      expect(screen.getByRole('button', { name: '4' })).toHaveAttribute(
        'aria-disabled',
        'true',
      );
      expect(screen.getByRole('button', { name: '7' })).not.toHaveAttribute(
        'aria-disabled',
        'true',
      );
      expect(screen.getByRole('button', { name: '16' })).toHaveAttribute(
        'aria-disabled',
        'true',
      );

      await userEvent.click(
        screen.getAllByRole('button', { name: /change date/i })[1],
      );

      expect(screen.getByRole('button', { name: '9' })).toHaveAttribute(
        'aria-disabled',
        'true',
      );
      expect(screen.getByRole('button', { name: '18' })).not.toHaveAttribute(
        'aria-disabled',
        'true',
      );
      expect(screen.getByRole('button', { name: '21' })).toHaveAttribute(
        'aria-disabled',
        'true',
      );
    });

    it('should have no accessibility violations', async () => {
      const { container } = render(<DateFilter {...dateRangeProps} />);
      const actual = await axe(container);
      expect(actual).toHaveNoViolations();
    });
  });
});
