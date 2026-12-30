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

import {
  afterEach,
  beforeAll,
  afterAll,
  beforeEach,
  describe,
  expect,
  it,
  type Mock,
  vi,
} from 'vitest';
import { fireEvent, within } from '@testing-library/react';
import { createRef, useCallback, useState } from 'react';

import {
  act,
  axe,
  render,
  userEvent,
  screen,
  waitFor,
} from '../../util/test-utils.js';
import { useMedia } from '../../hooks/useMedia/index.js';
import { Button } from '../Button/index.js';

import { luna, mochi, oliver, pepper, options } from './fixtures.js';
import {
  AutocompleteInput,
  type AutocompleteInputProps,
} from './AutocompleteInput.js';

declare const process: {
  env: { NODE_ENV: string };
};

vi.mock('../../hooks/useMedia/index.js');

const props: AutocompleteInputProps = {
  options,
  onSearch: vi.fn(),
  onClear: vi.fn(),
  onChange: vi.fn(),
  label: 'label',
  value: undefined,
};
describe('AutocompleteInput', () => {
  beforeAll(() => {
    HTMLElement.prototype.scrollIntoView = vi.fn();

    (useMedia as Mock).mockReturnValue(false);
  });

  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it('should forward a ref', () => {
    const ref = createRef<HTMLInputElement>();
    render(<AutocompleteInput {...props} ref={ref} />);
    const input = screen.queryByRole('combobox');
    expect(ref.current).toBe(input);
  });

  it('should support opting out of password manager suggestions', () => {
    const { rerender } = render(<AutocompleteInput {...props} />);
    const input = screen.getByRole('combobox');
    const attributes = [
      'data-1p-ignore',
      'data-bwignore',
      'data-lpignore',
      'data-op-ignore',
      'data-protonpass-ignore',
    ];

    for (const attribute of attributes) {
      expect(input).not.toHaveAttribute(attribute);
    }

    rerender(<AutocompleteInput {...props} passwordManagerIgnore />);

    for (const attribute of attributes) {
      expect(input).toHaveAttribute(attribute, 'true');
    }
    expect(input).not.toHaveAttribute('passwordManagerIgnore');
  });

  it('should merge a custom class name with the default ones', () => {
    const className = 'foo';
    render(<AutocompleteInput {...props} inputClassName={className} />);
    const input = screen.queryByRole('combobox');
    expect(input?.className).toContain(className);
  });

  it('should throw CircuitError passed an array in single selection mode', () => {
    // Silence the console.error output and switch to development mode to throw the error
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    process.env.NODE_ENV = 'development';
    expect(() =>
      render(<AutocompleteInput {...props} value={options.slice(0, 2)} />),
    ).toThrow();
    process.env.NODE_ENV = 'test';
    vi.restoreAllMocks();
  });

  it('should fire onClear when the clear button is clicked', async () => {
    render(
      <AutocompleteInput
        {...props}
        value={{ label: 'Foo', value: 'bar' }}
        onClear={props.onClear}
      />,
    );

    const clearButton = screen.getByRole('button', { name: 'Clear' });
    await userEvent.click(clearButton);
    act(() => {
      vi.runAllTimers();
    });
    expect(props.onClear).toHaveBeenCalledOnce();
  });

  it("should restore display value on blur if user doesn't make a selection", async () => {
    render(
      <AutocompleteInput {...props} value={{ label: 'Foo', value: 'bar' }} />,
    );

    const input = screen.getByRole('combobox', { name: props.label });
    expect(input).toHaveValue('Foo');

    // simulate user typing
    await userEvent.type(input, 'baz');
    // wait for debounce
    act(() => {
      vi.runAllTimers();
    });
    expect(input).toHaveValue('baz');

    // simulate click outside
    await userEvent.click(document.body);
    expect(input).toHaveValue('Foo');
    expect(props.onSearch).toHaveBeenLastCalledWith('');
  });

  it('should reset filtered options after blur without selection when options are derived from onSearch', async () => {
    const selected = options[0];
    const filterByQuery = (query: string) =>
      options.filter((option) =>
        option.label.toLowerCase().includes(query.trim().toLowerCase()),
      );

    function ControlledAutocomplete() {
      const [value, setValue] = useState(selected);
      const [filteredOptions, setFilteredOptions] = useState(options);
      const onSearch = useCallback((query: string) => {
        props.onSearch(query);
        setFilteredOptions(filterByQuery(query));
      }, []);

      return (
        <AutocompleteInput
          {...props}
          value={value}
          options={filteredOptions}
          onSearch={onSearch}
          onChange={setValue}
        />
      );
    }

    render(<ControlledAutocomplete />);
    const input = screen.getByRole('combobox', { name: props.label });

    await userEvent.click(input);
    await userEvent.clear(input);
    await userEvent.type(input, 'lu');
    act(() => {
      vi.runAllTimers();
    });
    expect(screen.getAllByRole('option')).toHaveLength(1);

    act(() => {
      input.blur();
    });
    expect(props.onSearch).toHaveBeenLastCalledWith('');

    await userEvent.click(input);
    expect(screen.getAllByRole('option')).toHaveLength(options.length);
  });

  it('should call onSearch when the user types', async () => {
    render(<AutocompleteInput {...props} />);

    await userEvent.type(screen.getByRole('combobox'), 'f');
    act(() => {
      vi.runAllTimers();
    });
    expect(props.onSearch).toHaveBeenCalledOnce();
  });

  it('should debounce onSearch calls', async () => {
    render(<AutocompleteInput {...props} />);
    const input = screen.getByRole('combobox');

    await userEvent.type(input, 'f');
    expect(props.onSearch).not.toHaveBeenCalled();

    vi.advanceTimersByTime(100);

    expect(props.onSearch).not.toHaveBeenCalled();

    await userEvent.type(input, 'oo');
    expect(props.onSearch).not.toHaveBeenCalled();

    vi.advanceTimersByTime(300);

    expect(props.onSearch).toHaveBeenCalledOnce();
  });

  it('should call search exactly once when searching and selecting a value', async () => {
    function ControlledAutocomplete() {
      const [value, setValue] = useState<AutocompleteInputProps['value']>();
      return <AutocompleteInput {...props} value={value} onChange={setValue} />;
    }
    render(<ControlledAutocomplete />);
    const input = screen.getByRole('combobox');

    await userEvent.type(input, 'lu');
    act(() => {
      vi.runAllTimers();
    });
    (props.onSearch as Mock).mockClear();

    await userEvent.click(screen.getByText(options[0].label));
    act(() => {
      vi.runAllTimers();
    });

    expect(input).toHaveValue(options[0].label);
    expect(props.onSearch).toHaveBeenCalledExactlyOnceWith('');
  });

  it('should cancel the pending search and clear the input when closed without a selection', async () => {
    render(<AutocompleteInput {...props} />);
    const input = screen.getByRole('combobox');

    await userEvent.type(input, 'lu');
    await userEvent.click(document.body);
    act(() => {
      vi.runAllTimers();
    });

    expect(input).toHaveValue('');
    expect(props.onSearch).toHaveBeenCalledExactlyOnceWith('');
  });

  it('should reset the search when closed right after emptying the input', async () => {
    render(<AutocompleteInput {...props} />);
    const input = screen.getByRole('combobox');

    await userEvent.type(input, 'lu');
    act(() => {
      vi.runAllTimers();
    });
    await userEvent.clear(input);
    await userEvent.click(document.body);

    expect(props.onSearch).toHaveBeenLastCalledWith('');
  });

  it('should cancel the pending search on unmount', async () => {
    const { unmount } = render(<AutocompleteInput {...props} />);

    await userEvent.type(screen.getByRole('combobox'), 'lu');
    unmount();
    vi.runAllTimers();

    expect(props.onSearch).not.toHaveBeenCalled();
  });

  it('should cancel the pending search when the query becomes too short', async () => {
    render(<AutocompleteInput {...props} minQueryLength={2} />);

    await userEvent.type(screen.getByRole('combobox'), 'lu{Backspace}');
    act(() => {
      vi.runAllTimers();
    });

    expect(props.onSearch).not.toHaveBeenCalled();
  });

  it('should debounce onSearch when the callback changes between renders', async () => {
    const onSearch = vi.fn();
    const { rerender } = render(
      <AutocompleteInput {...props} onSearch={vi.fn()} />,
    );

    await userEvent.type(screen.getByRole('combobox'), 'lu');
    rerender(<AutocompleteInput {...props} onSearch={onSearch} />);
    act(() => {
      vi.runAllTimers();
    });

    expect(onSearch).toHaveBeenCalledExactlyOnceWith('lu');
  });

  it('should keep the typed text when re-rendered with an equal value', async () => {
    const { rerender } = render(
      <AutocompleteInput {...props} value={{ ...options[0] }} />,
    );
    const input = screen.getByRole('combobox');
    await userEvent.clear(input);
    await userEvent.type(input, 'foo');

    rerender(<AutocompleteInput {...props} value={{ ...options[0] }} />);

    expect(input).toHaveValue('foo');
  });

  it('should stay empty when reopened after the value was reset', async () => {
    const { rerender } = render(
      <AutocompleteInput {...props} value={options[0]} />,
    );
    const input = screen.getByRole('combobox');

    rerender(<AutocompleteInput {...props} value={undefined} />);
    expect(input).toHaveValue('');

    await userEvent.click(input);
    expect(screen.getByRole('listbox')).toBeVisible();
    expect(input).toHaveValue('');
  });

  it('should debounce onSearch by a custom delay', async () => {
    render(<AutocompleteInput {...props} debounceDelay={1000} />);

    await userEvent.type(screen.getByRole('combobox'), 'lu');
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(props.onSearch).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(props.onSearch).toHaveBeenCalledExactlyOnceWith('lu');
  });

  it('should call onSearch synchronously on every change when the debounce delay is 0', () => {
    render(<AutocompleteInput {...props} debounceDelay={0} />);
    const input = screen.getByRole('combobox');

    fireEvent.change(input, { target: { value: 'l' } });
    expect(props.onSearch).toHaveBeenLastCalledWith('l');

    fireEvent.change(input, { target: { value: 'lu' } });
    expect(props.onSearch).toHaveBeenLastCalledWith('lu');
    expect(props.onSearch).toHaveBeenCalledTimes(2);
  });

  it('should respect the minimum query length when the debounce delay is 0', () => {
    render(
      <AutocompleteInput {...props} debounceDelay={0} minQueryLength={2} />,
    );
    const input = screen.getByRole('combobox');

    fireEvent.change(input, { target: { value: 'l' } });
    expect(props.onSearch).not.toHaveBeenCalled();

    fireEvent.change(input, { target: { value: 'lu' } });
    expect(props.onSearch).toHaveBeenCalledExactlyOnceWith('lu');
  });

  it('should call onChange when an option is clicked and close the list box', async () => {
    render(<AutocompleteInput {...props} />);
    await userEvent.click(screen.getByRole('combobox', { name: props.label }));
    expect(screen.queryByRole('listbox')).toBeVisible();

    await userEvent.click(screen.getByText(options[0].label));
    expect(props.onChange).toHaveBeenCalledWith(options[0]);
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('should call onChange when Enter key pressed on an option and close the list box', async () => {
    render(<AutocompleteInput {...props} />);

    // open the options
    const input = screen.getByRole('combobox', { name: props.label });
    await userEvent.click(input);
    expect(screen.getByRole('listbox')).toBeVisible();
    // select first option
    await userEvent.keyboard('{ArrowDown}');
    expect(input).toHaveAttribute(
      'aria-activedescendant',
      `option-${input.getAttribute('data-id')}-0`,
    );
    // press Enter
    await userEvent.keyboard('{Enter}');

    expect(props.onChange).toHaveBeenCalledWith(props.options[0]);
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('should call onChange with the full option object, including additional data', async () => {
    render(<AutocompleteInput {...props} options={[pepper]} />);
    await userEvent.click(screen.getByRole('combobox', { name: props.label }));
    expect(screen.queryByRole('listbox')).toBeVisible();

    await userEvent.click(screen.getByText(pepper.label));
    expect(props.onChange).toHaveBeenCalledWith(pepper);
  });

  describe('Opening the list box', () => {
    it('should open list box if the user types anything', async () => {
      render(<AutocompleteInput {...props} />);
      const input = screen.getByRole('combobox', { name: props.label });
      await userEvent.type(input, 'AZERTY');
      act(() => {
        vi.runAllTimers();
      });
      expect(props.onSearch).toHaveBeenCalledExactlyOnceWith('AZERTY');

      expect(screen.getByRole('listbox')).toBeVisible();
    });

    it('should show the results in the top layer', async () => {
      const showPopover = vi.spyOn(HTMLElement.prototype, 'showPopover');
      render(<AutocompleteInput {...props} />);
      expect(
        screen.queryByRole('listbox', { hidden: true }),
      ).not.toBeInTheDocument();

      await userEvent.type(
        screen.getByRole('combobox', { name: props.label }),
        'AZERTY',
      );
      act(() => {
        vi.runAllTimers();
      });

      expect(showPopover).toHaveBeenCalledOnce();
      expect(showPopover.mock.contexts[0]).toHaveAttribute('popover', 'manual');
      showPopover.mockRestore();
    });

    it('should remove the results from the DOM when the list box closes', async () => {
      render(<AutocompleteInput {...props} />);
      await userEvent.click(
        screen.getByRole('combobox', { name: props.label }),
      );
      await userEvent.keyboard('{ArrowDown}');
      expect(screen.getByRole('listbox')).toBeInTheDocument();

      await userEvent.keyboard('{Enter}');

      expect(
        screen.queryByRole('listbox', { hidden: true }),
      ).not.toBeInTheDocument();
    });

    it('should render the results without the popover attribute when the Popover API is not supported', async () => {
      const descriptor = Object.getOwnPropertyDescriptor(
        HTMLElement.prototype,
        'showPopover',
      );
      Reflect.deleteProperty(HTMLElement.prototype, 'showPopover');
      try {
        render(<AutocompleteInput {...props} />);
        await userEvent.type(
          screen.getByRole('combobox', { name: props.label }),
          'AZERTY',
        );
        act(() => {
          vi.runAllTimers();
        });

        expect(screen.getByRole('listbox')).toBeVisible();
        // eslint-disable-next-line testing-library/no-node-access
        expect(screen.queryByRole('listbox')?.closest('[popover]')).toBeNull();
      } finally {
        if (descriptor) {
          Object.defineProperty(
            HTMLElement.prototype,
            'showPopover',
            descriptor,
          );
        }
      }
    });

    it('should open list box when options are available', async () => {
      const { rerender } = render(
        <AutocompleteInput {...props} options={[]} />,
      );
      const input = screen.getByRole('combobox', { name: props.label });
      await userEvent.type(input, 'f');
      act(() => {
        vi.runAllTimers();
      });
      expect(props.onSearch).toHaveBeenCalledExactlyOnceWith('f');

      rerender(<AutocompleteInput {...props} options={options} />);

      const listbox = screen.getByRole('listbox');
      expect(listbox).toBeVisible();

      expect(screen.getAllByRole('option')).toHaveLength(options.length);
      expect(screen.getAllByRole('status')[1]).toHaveTextContent(
        `${options.length} results found`,
      );
    });

    it('should open list box on arrow down key press', async () => {
      render(<AutocompleteInput {...props} />);

      await userEvent.keyboard('{Tab}');

      expect(screen.getByRole('combobox', { name: props.label })).toHaveFocus();

      await userEvent.keyboard('{ArrowDown}');

      expect(screen.getByRole('listbox')).toBeVisible();
    });

    it('should open list box on arrow up key press', async () => {
      render(<AutocompleteInput {...props} />);

      await userEvent.keyboard('{Tab}');

      expect(screen.getByRole('combobox', { name: props.label })).toHaveFocus();

      await userEvent.keyboard('{ArrowUp}');

      expect(screen.getByRole('listbox')).toBeVisible();
    });

    it('should not open the list box on Escape or modifier keys', async () => {
      render(<AutocompleteInput {...props} />);

      await userEvent.keyboard('{Tab}');
      expect(screen.getByRole('combobox', { name: props.label })).toHaveFocus();

      await userEvent.keyboard('{Escape}{Shift}{Meta}');

      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });

    it('should open list box on click when input is clicked and has options', async () => {
      render(<AutocompleteInput {...props} />);

      await userEvent.click(
        screen.getByRole('combobox', { name: props.label }),
      );
      expect(screen.getByRole('listbox')).toBeVisible();
    });
    it('should not open the list box on click when input is readOnly', async () => {
      render(<AutocompleteInput {...props} readOnly />);

      await userEvent.click(
        screen.getByRole('combobox', { name: props.label }),
      );
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });
    it('should not open the list box on click when input is disabled', async () => {
      render(<AutocompleteInput {...props} disabled />);

      await userEvent.click(
        screen.getByRole('combobox', { name: props.label }),
      );
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });
  });

  describe('Closing the list box', () => {
    it('should close the list box when the readOnly prop becomes truthy', async () => {
      const { rerender } = render(<AutocompleteInput {...props} />);
      const input = screen.getByRole('combobox', { name: props.label });
      await userEvent.click(input);
      expect(screen.getByRole('listbox')).toBeVisible();
      rerender(<AutocompleteInput {...props} readOnly />);
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });

    it('should close the list box when the disabled prop becomes truthy', async () => {
      const { rerender } = render(<AutocompleteInput {...props} />);
      await userEvent.click(
        screen.getByRole('combobox', { name: props.label }),
      );
      expect(screen.getByRole('listbox')).toBeVisible();
      rerender(<AutocompleteInput {...props} disabled />);
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });

    it('should close the list box and restore value when the escape key is pressed', async () => {
      render(<AutocompleteInput {...props} value={options[0]} />);
      await userEvent.click(
        screen.getByRole('combobox', { name: props.label }),
      );
      expect(screen.getByRole('listbox')).toBeVisible();
      await userEvent.type(screen.getByRole('combobox'), 'l');
      await userEvent.keyboard('{Escape}');
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
      expect(screen.getByRole('combobox', { name: props.label })).toHaveValue(
        'Mochi',
      );
    });

    it('should close the list box and restore value on outside click', async () => {
      render(<AutocompleteInput {...props} value={options[0]} />);
      await userEvent.click(
        screen.getByRole('combobox', { name: props.label }),
      );
      expect(screen.getByRole('listbox')).toBeVisible();
      expect(screen.getByRole('listbox')).toBeVisible();
      await userEvent.click(document.body);
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
      expect(screen.getByRole('combobox', { name: props.label })).toHaveValue(
        'Mochi',
      );
    });

    it('should close the list box when focus moves outside the component', async () => {
      render(<AutocompleteInput {...props} />);
      await userEvent.click(
        screen.getByRole('combobox', { name: props.label }),
      );
      expect(screen.getByRole('listbox')).toBeVisible();
      await userEvent.keyboard('{Tab}');

      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });

    it('should close the list box when Enter key is pressed', async () => {
      render(<AutocompleteInput {...props} />);

      await userEvent.click(screen.getByLabelText(props.label));

      await userEvent.keyboard('{ArrowDown}');

      expect(screen.getByRole('listbox')).toBeVisible();

      await userEvent.keyboard('{Enter}');
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
      expect(props.onSearch).not.toHaveBeenCalled();
    });

    it('should close the list box when focus moves to another element via Tab', async () => {
      render(
        <>
          <AutocompleteInput {...props} onClear={undefined} />
          <Button>Next field</Button>
        </>,
      );
      await userEvent.click(
        screen.getByRole('combobox', { name: props.label }),
      );
      expect(screen.getByRole('listbox')).toBeVisible();

      await userEvent.tab();

      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });
  });

  describe('Multi-selection', () => {
    it('should throw CircuitError passed a single value in multi-selection mode', () => {
      // Silence the console.error output and switch to development mode to throw the error
      vi.spyOn(console, 'error').mockImplementation(() => undefined);
      process.env.NODE_ENV = 'development';
      expect(() =>
        render(<AutocompleteInput {...props} value={options[0]} multiple />),
      ).toThrow();
      process.env.NODE_ENV = 'test';
      vi.restoreAllMocks();
    });
    it('should render the selected values as tags', () => {
      render(
        <AutocompleteInput {...props} multiple value={options.slice(0, 2)} />,
      );
      expect(screen.getByText(options[0].label)).toBeVisible();
      expect(screen.getByText(options[1].label)).toBeVisible();
      expect(
        screen.getByRole('button', { name: `Remove ${options[0].label}` }),
      ).toBeVisible();
      expect(
        screen.getByRole('button', { name: `Remove ${options[1].label}` }),
      ).toBeVisible();
    });
    it('should call onChange with the correct value when the Remove option button is clicked', async () => {
      render(
        <AutocompleteInput {...props} multiple value={options.slice(0, 2)} />,
      );

      await userEvent.click(
        screen.getByRole('button', { name: `Remove ${options[0].label}` }),
      );
      expect(props.onChange).toHaveBeenCalledExactlyOnceWith(options[0]);
    });
    it('should select a value, call onChange and close the list box', async () => {
      render(
        <AutocompleteInput {...props} multiple value={options.slice(0, 2)} />,
      );
      await userEvent.click(screen.getByRole('combobox'));
      expect(screen.getByRole('listbox')).toBeVisible();

      await userEvent.click(screen.queryAllByRole('option')[0]);
      expect(props.onChange).toHaveBeenCalledExactlyOnceWith(options[0]);
    });
    it('should cancel the pending search when an option is selected', async () => {
      render(<AutocompleteInput {...props} multiple value={[]} />);
      await userEvent.type(screen.getByRole('combobox'), 'lu');
      await userEvent.click(screen.getAllByRole('option')[0]);
      act(() => {
        vi.runAllTimers();
      });

      expect(props.onSearch).not.toHaveBeenCalled();
    });
    it('should call onChange if field has values and user pressed backspace key', async () => {
      render(
        <AutocompleteInput {...props} multiple value={options.slice(0, 2)} />,
      );
      await userEvent.click(screen.getByRole('combobox'));
      await userEvent.keyboard('{Backspace}');

      expect(props.onChange).toHaveBeenCalledExactlyOnceWith(options[1]);
    });
  });

  describe('Free form', () => {
    it('should display new suggestion', async () => {
      render(<AutocompleteInput {...props} allowNewItems />);
      const input = screen.getByRole('combobox', { name: props.label });
      await userEvent.type(input, 'AZERTY');
      act(() => {
        vi.runAllTimers();
      });
      expect(props.onSearch).toHaveBeenCalledExactlyOnceWith('AZERTY');

      expect(screen.getByRole('listbox')).toBeVisible();
      expect(screen.getByRole('option', { name: 'AZERTY' })).toBeVisible();
    });

    it("should allow setting new suggestion's value on Enter press", async () => {
      render(<AutocompleteInput {...props} allowNewItems />);
      const input = screen.getByRole('combobox', { name: props.label });
      await userEvent.type(input, 'AZERTY');
      act(() => {
        vi.runAllTimers();
      });
      expect(props.onSearch).toHaveBeenCalledExactlyOnceWith('AZERTY');

      expect(screen.getByRole('listbox')).toBeVisible();
      await userEvent.keyboard('{Enter}');

      expect(props.onChange).toHaveBeenCalledWith({
        label: 'AZERTY',
        value: 'AZERTY',
      });
    });

    it("should allow setting new suggestion's value when clicked", async () => {
      render(<AutocompleteInput {...props} allowNewItems />);
      const input = screen.getByRole('combobox', { name: props.label });
      await userEvent.type(input, 'AZERTY');
      act(() => {
        vi.runAllTimers();
      });
      expect(props.onSearch).toHaveBeenCalledExactlyOnceWith('AZERTY');

      expect(screen.getByRole('listbox')).toBeVisible();
      await userEvent.click(screen.getByRole('option', { name: 'AZERTY' }));

      expect(props.onChange).toHaveBeenCalledWith(
        expect.objectContaining({
          label: 'AZERTY',
          value: 'AZERTY',
        }),
      );
    });
  });

  describe('Immersive', () => {
    beforeEach(() => {
      (useMedia as Mock).mockReturnValue(true);
    });
    afterAll(() => {
      (useMedia as Mock).mockReturnValue(false);
    });

    it('should open in a modal dialog on (any) key press', async () => {
      render(<AutocompleteInput {...props} variant="immersive" />);
      await userEvent.keyboard('{Tab}');
      await userEvent.keyboard('m');

      const dialog = screen.getByRole('dialog');
      expect(dialog).toBeVisible();
    });

    it('should open in a modal dialog on click', async () => {
      render(<AutocompleteInput {...props} variant="immersive" />);
      await userEvent.click(screen.getByLabelText(props.label));

      expect(screen.getByRole('dialog')).toBeVisible();
    });

    it('should call onClear', async () => {
      render(
        <AutocompleteInput {...props} variant="immersive" value={options[0]} />,
      );
      const clearButton = screen.getByRole('button', { name: 'Clear' });

      await userEvent.click(clearButton);
      expect(props.onClear).toHaveBeenCalledOnce();
    });

    it('should call onSearch when user types in field', async () => {
      render(<AutocompleteInput {...props} variant="immersive" />);
      await userEvent.click(screen.getByLabelText(props.label));

      expect(screen.getByRole('dialog')).toBeVisible();
      await userEvent.type(screen.getByRole('combobox'), 'f');
      act(() => {
        vi.runAllTimers();
      });
      expect(props.onSearch).toHaveBeenCalledExactlyOnceWith('f');
    });

    it('should select a value, call onChange and close the dialog', async () => {
      render(<AutocompleteInput {...props} variant="immersive" />);
      await userEvent.click(screen.getByLabelText(props.label));

      expect(screen.getByRole('dialog')).toBeVisible();
      expect(screen.getByRole('listbox')).toBeVisible();
      expect(screen.getAllByRole('option')).toHaveLength(props.options.length);

      await userEvent.click(screen.getByText(options[0].label));
      act(() => {
        vi.runAllTimers();
      });
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(props.onChange).toHaveBeenCalledWith(options[0]);
    });

    it('should render with selected value', async () => {
      const selectedValue = options[0];
      render(
        <AutocompleteInput
          {...props}
          variant="immersive"
          value={selectedValue}
        />,
      );
      const input = screen.getByLabelText(props.label);
      expect(input).toHaveValue(selectedValue.label);
      await userEvent.click(input);
      const dialog = screen.getByRole('dialog');
      expect(dialog).toBeVisible();
      expect(screen.getByRole('listbox')).toBeVisible();
      expect(
        within(dialog).getByRole('combobox', { name: props.label }),
      ).toHaveValue(selectedValue.label);
    });

    it('should clear the presentation field when the value is reset', () => {
      const { rerender } = render(
        <AutocompleteInput {...props} variant="immersive" value={options[0]} />,
      );
      rerender(
        <AutocompleteInput {...props} variant="immersive" value={undefined} />,
      );
      expect(screen.getByLabelText(props.label)).toHaveValue('');
    });

    it('should not open the list box on click when input is readOnly', async () => {
      render(<AutocompleteInput {...props} variant="immersive" readOnly />);

      await userEvent.click(screen.getByLabelText(props.label));
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    it('should not open the list box on click when input is disabled', async () => {
      render(<AutocompleteInput {...props} variant="immersive" disabled />);

      await userEvent.click(screen.getByLabelText(props.label));
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('should call onSearch with an empty string when the modal is dismissed without selection', async () => {
      render(
        <AutocompleteInput {...props} variant="immersive" value={options[0]} />,
      );

      await userEvent.click(screen.getByLabelText(props.label));
      const dialog = screen.getByRole('dialog');
      const combobox = within(dialog).getByRole('combobox', {
        name: props.label,
      });

      await userEvent.type(combobox, 'zzz');
      act(() => {
        vi.runAllTimers();
      });

      await userEvent.click(screen.getByRole('button', { name: 'Close' }));
      act(() => {
        vi.advanceTimersByTime(300);
      });

      await waitFor(() => {
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      });
      expect(props.onSearch).toHaveBeenLastCalledWith('');
    });
  });

  describe('Loading state', () => {
    it('should render the default loading message when isLoading is true', async () => {
      render(
        <AutocompleteInput
          {...props}
          options={[]}
          isLoading
          loadingLabel="Loading..."
        />,
      );
      await userEvent.type(screen.getByRole('combobox'), 'l');

      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
      expect(screen.getByText('Loading...')).toBeVisible();
      expect(screen.getByTestId('options-loading-spinner')).toBeVisible();
    });

    it('should render custom loading message when isLoading is true', async () => {
      const message = 'Fetching your contacts...';
      render(
        <AutocompleteInput
          {...props}
          options={[]}
          isLoading
          loadingLabel={message}
        />,
      );
      await userEvent.type(screen.getByRole('combobox'), 'l');
      expect(screen.getByText(message)).toBeVisible();
    });
  });

  describe('No results state', () => {
    it('should render the default no results message when no results are found', async () => {
      render(<AutocompleteInput {...props} options={[]} />);
      await userEvent.type(screen.getByRole('combobox'), 'l');

      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
      expect(screen.getByText('No results found')).toBeVisible();
      expect(screen.getAllByRole('status')[1]).toHaveTextContent(
        '0 results found',
      );
    });

    it('should render the custom no results string message no results are found', async () => {
      const message = "Couldn't find any results";
      render(
        <AutocompleteInput
          {...props}
          options={[]}
          noResultsMessage={message}
        />,
      );
      await userEvent.type(screen.getByRole('combobox'), 'l');
      expect(screen.getByText(message)).toBeVisible();
    });

    it('should render the custom no results node message no results are found', async () => {
      const message = (
        <Button size="s" variant="secondary" href="#">
          Contact support
        </Button>
      );
      render(
        <AutocompleteInput
          {...props}
          options={[]}
          noResultsMessage={message}
        />,
      );
      await userEvent.type(screen.getByRole('combobox'), 'l');
      expect(screen.getByText('Contact support')).toBeVisible();
    });
  });

  describe('a11y', () => {
    it('should have no accessibility violations', async () => {
      const { container } = render(<AutocompleteInput {...props} />);
      const actual = await axe(container);
      expect(actual).toHaveNoViolations();
    });

    it('should have the correct attributes', async () => {
      render(<AutocompleteInput {...props} />);
      const input = screen.getByLabelText(props.label);
      expect(input).toHaveRole('combobox');
      expect(input).toHaveAttribute('aria-autocomplete', 'list');
      expect(input).toHaveAttribute('aria-expanded', 'false');

      await userEvent.click(input);

      expect(screen.getByRole('listbox')).toBeVisible();
      expect(input).toHaveAttribute('aria-expanded', 'true');

      const listboxId = screen.getByRole('listbox').getAttribute('id');
      expect(input).toHaveAttribute('aria-controls', listboxId);
      expect(screen.getAllByRole('option')).toHaveLength(options.length);
    });

    it('should apply the correct aria-activedescendant attribute', async () => {
      const { rerender } = render(
        <AutocompleteInput {...props} options={[mochi, luna, oliver]} />,
      );
      const input = screen.getByLabelText(props.label);
      await userEvent.click(input);
      await userEvent.keyboard('{ArrowDown}');
      expect(input).toHaveAttribute(
        'aria-activedescendant',
        `option-${input.getAttribute('data-id')}-0`,
      );
      await userEvent.keyboard('{ArrowDown}');
      expect(input).toHaveAttribute(
        'aria-activedescendant',
        `option-${input.getAttribute('data-id')}-1`,
      );
      await userEvent.keyboard('{ArrowUp}');
      expect(input).toHaveAttribute(
        'aria-activedescendant',
        `option-${input.getAttribute('data-id')}-0`,
      );

      rerender(
        <AutocompleteInput
          {...props}
          options={[mochi, luna, oliver]}
          isLoading
        />,
      );
      expect(input).not.toHaveAttribute('aria-activedescendant');
    });

    it('should keep the focus on the input while navigating and clicking options', async () => {
      render(<AutocompleteInput {...props} multiple value={[]} />);
      const input = screen.getByRole('combobox');
      const onBlur = vi.fn();
      input.addEventListener('blur', onBlur);

      await userEvent.click(input);
      await userEvent.keyboard('{ArrowDown}{ArrowDown}');
      expect(input).toHaveFocus();

      await userEvent.click(screen.getAllByRole('option')[2]);
      expect(props.onChange).toHaveBeenCalledExactlyOnceWith(options[2]);
      expect(input).toHaveFocus();
      expect(onBlur).not.toHaveBeenCalled();
    });

    it('should move the focus past the options on Tab', async () => {
      render(
        <>
          <AutocompleteInput {...props} />
          <Button>Next field</Button>
        </>,
      );
      await userEvent.click(screen.getByRole('combobox'));
      await userEvent.keyboard('{ArrowDown}');
      await userEvent.tab();

      expect(screen.getByRole('button', { name: 'Next field' })).toHaveFocus();
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });

    it('should not open the list box when tabbing through a closed input', async () => {
      render(
        <>
          <AutocompleteInput
            {...props}
            action={{ children: 'Add item', onClick: vi.fn() }}
          />
          <Button>Next field</Button>
        </>,
      );
      await userEvent.tab();
      await userEvent.tab();

      expect(screen.getByRole('button', { name: 'Next field' })).toHaveFocus();
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });

    it('should not reference an option that is not rendered', async () => {
      const { rerender } = render(<AutocompleteInput {...props} />);
      const input = screen.getByRole('combobox');
      await userEvent.click(input);
      await userEvent.keyboard('{ArrowUp}');
      expect(input).toHaveAttribute(
        'aria-activedescendant',
        screen.getAllByRole('option')[options.length - 1].id,
      );

      rerender(<AutocompleteInput {...props} options={[mochi]} />);
      expect(input).not.toHaveAttribute('aria-activedescendant');

      rerender(<AutocompleteInput {...props} options={[]} />);
      await userEvent.keyboard('{ArrowDown}');
      expect(input).not.toHaveAttribute('aria-activedescendant');
    });

    it('should select the new option when new items are allowed', async () => {
      render(
        <AutocompleteInput {...props} options={[mochi, luna]} allowNewItems />,
      );
      await userEvent.type(screen.getByRole('combobox'), 'AZERTY');
      await userEvent.keyboard('{ArrowUp}{Enter}');

      expect(props.onChange).toHaveBeenCalledExactlyOnceWith({
        value: 'AZERTY',
        label: 'AZERTY',
      });
    });
  });
});
