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

'use client';

import {
  type ChangeEvent,
  type KeyboardEventHandler,
  type MouseEventHandler,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  autoUpdate,
  flip,
  offset,
  shift,
  size as floatingSize,
  type SizeOptions,
  useFloating,
} from '@floating-ui/react-dom';

import type { ClickEvent } from '../../types/events.js';
import { applyMultipleRefs } from '../../util/refs.js';
import { useTranslations } from '../../hooks/useTranslations/useTranslations.js';
import type { Locale } from '../../util/i18n.js';
import { useEscapeKey } from '../../hooks/useEscapeKey/index.js';
import {
  isArrowDown,
  isArrowUp,
  isBackspace,
  isEnter,
} from '../../util/key-codes.js';
import { changeInputValue } from '../../util/input-value.js';
import { useLatest } from '../../hooks/useLatest/index.js';
import { debounce } from '../../util/helpers.js';
import { Modal } from '../Modal/index.js';
import { useMedia } from '../../hooks/useMedia/index.js';
import { Body } from '../Body/index.js';
import { isString } from '../../util/type-check.js';
import { CircuitError } from '../../util/errors.js';

import { translations } from './translations/index.js';
import classes from './AutocompleteInput.module.css';
import {
  getOptionByValue,
  isGroup,
  shouldShowNewOption,
} from './AutocompleteInputService.js';
import { Results, type ResultsProps } from './components/Results/Results.js';
import {
  ComboboxInput,
  type ComboboxInputProps,
} from './components/ComboboxInput/ComboboxInput.js';
import type { AutocompleteInputOption } from './components/Option/Option.js';
import { clsx } from '../../styles/clsx.js';
import { sharedClasses } from '../../styles/shared.js';

export type AutocompleteInputProps = Omit<
  ComboboxInputProps,
  | 'data-id'
  | 'value'
  | 'onChange'
  | 'moreResults'
  | 'removeTagButtonLabel'
  | 'tags'
  | 'onTagRemove'
  | 'isOpen'
  | 'autoComplete'
> &
  Pick<
    ResultsProps,
    | 'isLoading'
    | 'loadingLabel'
    | 'noResultsMessage'
    | 'loadMore'
    | 'isLoadingMore'
    | 'action'
    | 'allowNewItems'
    | 'multiple'
    | 'options'
  > & {
    /**
     * the selected item(s)
     */
    value: AutocompleteInputOption | AutocompleteInputOption[] | undefined;
    /**
     * A callback function fired when the search text value changes.
     * Use this callback to update the `options` prop based on the user's input.
     */
    onSearch: (value: string) => void;
    /**
     * A callback function fired when an option is selected.
     */
    onChange: (option: AutocompleteInputOption) => void;
    /**
     * The minimum length of the search query that would trigger an `onChange` event.
     * @default 0
     */
    minQueryLength?: number;
    /**
     * The time in milliseconds to wait after the user stops typing before
     * calling `onSearch`. Use `0` to call `onSearch` immediately on every change.
     * @default 300
     */
    debounceDelay?: number;
    /**
     * Use the `immersive` to open the list in a modal view on mobile, for an immersive, focused experience.
     * @default 'contextual'
     * */
    variant?: 'contextual' | 'immersive';
    /**
     * Removes the floating container of the results
     * so that the component can be embedded in other containers.
     * */
    embedded?: boolean;
    /**
     * One or more [IETF BCP 47](https://en.wikipedia.org/wiki/IETF_language_tag)
     * locale identifiers such as `'de-DE'` or `['GB', 'en-US']`.
     * When passing an array, the first supported locale is used.
     * Defaults to `navigator.language` in supported environments.
     */
    locale?: Locale;
    /**
     * A custom label for the "Load more" button.
     */
    loadMoreLabel?: ResultsProps['loadMoreLabel'];
  };
const boundaryPadding = 8;

const sizeOptions: SizeOptions = {
  padding: boundaryPadding,
  apply({ availableHeight, elements, rects }) {
    const width = `${rects.reference.width}px`;
    elements.floating.style.width = width;
    elements.floating.style.maxWidth = width;
    elements.floating.style.setProperty(
      '--results-max-height',
      `${availableHeight}px`,
    );
  },
};

export function AutocompleteInput({
  label,
  value,
  options,
  onClear,
  onSearch,
  onChange,
  isLoading,
  isLoadingMore,
  loadingLabel,
  noResultsMessage,
  locale,
  readOnly,
  disabled,
  minQueryLength = 0,
  debounceDelay = 300,
  action,
  loadMore,
  embedded,
  onKeyDown,
  onClick,
  allowNewItems,
  variant = 'contextual',
  size = 'm',
  'aria-setsize': ariaSetSize,
  multiple = false,
  loadMoreLabel: loadMoreLabelProp,
  ref,
  ...props
}: AutocompleteInputProps) {
  const {
    noResultsMessage: defaultNoResultsMessage,
    loadMoreLabel,
    resultsFound,
    clearLabel,
    moreResults,
    removeTagButtonLabel,
  } = useTranslations(
    {
      locale,
      loadMoreLabel: loadMoreLabelProp,
      clearLabel: props.clearLabel,
    },
    translations,
  );

  const [searchText, setSearchText] = useState(
    Array.isArray(value) ? '' : (value?.label ?? ''),
  );

  // used only for immmersive variant
  const [presentationFieldValue, setPresentationFieldValue] = useState(
    Array.isArray(value) ? '' : (value?.label ?? ''),
  );
  const isMobile = useMedia('(max-width: 479px)');
  const hasTouch = !useMedia('(hover: hover) and (pointer: fine)');
  const isImmersive = isMobile && variant === 'immersive';
  const [isOpen, setIsOpen] = useState(false);
  const [activeOption, setActiveOption] = useState<number>();
  const comboboxRef = useRef<HTMLInputElement>(null);
  const inputWrapperRef = useRef<HTMLDivElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const presentationFieldRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const listboxId = useId();
  const autocompleteId = useId();
  const [supportsPopover, setSupportsPopover] = useState(false);

  if (
    process.env.NODE_ENV !== 'production' &&
    process.env.NODE_ENV !== 'test' &&
    multiple &&
    value !== undefined &&
    !Array.isArray(value)
  ) {
    throw new CircuitError(
      'AutocompleteInput',
      'You have passed a non array value to a multiple selection AutocompleteInput. Please pass an array of values instead.',
    );
  }

  if (
    process.env.NODE_ENV !== 'production' &&
    process.env.NODE_ENV !== 'test' &&
    !multiple &&
    value !== undefined &&
    Array.isArray(value)
  ) {
    throw new CircuitError(
      'AutocompleteInput',
      'You have passed an array value to a single selection AutocompleteInput. Please pass an object instead.',
    );
  }

  const optionValues: string[] = useMemo(
    () =>
      options
        .flatMap((option) => (isGroup(option) ? option.options : option))
        .map((option) => option.value),
    [options],
  );

  const totalOptions =
    optionValues.length +
    (shouldShowNewOption(optionValues, searchText, allowNewItems) ? 1 : 0);
  // The options can change while one is active, so we need to make sure that the active
  // option always refers to an option that is actually rendered.
  const activeIndex =
    activeOption !== undefined && activeOption < totalOptions
      ? activeOption
      : undefined;

  useEffect(() => {
    if (isLoading) {
      setActiveOption(undefined);
    }
  }, [isLoading]);

  const onSearchRef = useLatest(onSearch);
  // The last query that was passed to `onSearch`.
  const lastQueryRef = useRef('');

  const search = useCallback(
    (query: string) => {
      lastQueryRef.current = query;
      onSearchRef.current?.(query);
    },
    [onSearchRef],
  );

  const debouncedSearch = useMemo(
    () => debounce(search, debounceDelay),
    [search, debounceDelay],
  );

  useEffect(() => () => debouncedSearch.cancel(), [debouncedSearch]);

  const selectedLabel = Array.isArray(value) ? '' : (value?.label ?? '');

  // Reading the latest values from refs keeps the callbacks below stable, so
  // that typing doesn't re-render every option or re-subscribe the listeners.
  const onChangeRef = useLatest(onChange);
  const latestTextRef = useLatest({ searchText, selectedLabel });

  const closeResults = useCallback(() => {
    const latestText = latestTextRef.current;
    if (supportsPopover && popoverRef.current?.matches(':popover-open')) {
      popoverRef.current.hidePopover();
    }
    setIsOpen(false);
    debouncedSearch.cancel();

    setSearchText(latestText.selectedLabel);
    // Reset the options if they might be filtered by an abandoned query.
    if (
      (latestText.searchText &&
        latestText.searchText !== latestText.selectedLabel) ||
      lastQueryRef.current !== ''
    ) {
      search('');
    }

    setActiveOption(undefined);
  }, [search, debouncedSearch, latestTextRef, supportsPopover]);

  const onComboboxChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      const query = event.target.value;
      setSearchText(query);
      setIsOpen(true);
      setActiveOption(undefined);
      if (query.length < minQueryLength) {
        debouncedSearch.cancel();
      } else if (debounceDelay > 0) {
        debouncedSearch(query);
      } else {
        search(query);
      }
    },
    [minQueryLength, debounceDelay, debouncedSearch, search],
  );

  const onComboboxClear = useCallback(
    (event: ClickEvent) => {
      changeInputValue(comboboxRef.current, '');
      onClear?.(event);
    },
    [onClear],
  );

  const onPresentationFieldClear = useCallback(
    (event: ClickEvent) => {
      setPresentationFieldValue('');
      setSearchText('');
      changeInputValue(presentationFieldRef.current, '');
      setIsOpen(true);
      onClear?.(event);
    },
    [onClear],
  );

  const onPresentationFieldKeyDown = useCallback<
    KeyboardEventHandler<HTMLInputElement>
  >((event) => {
    // Shift is pressed before Tab when navigating backwards.
    if (event.key === 'Tab' || event.key === 'Shift') {
      return;
    }
    setIsOpen(true);
    setActiveOption(0);
  }, []);

  const onPresentationFieldClick = useCallback(() => {
    setIsOpen(true);
  }, []);

  const onComboboxClick = useCallback<MouseEventHandler<HTMLInputElement>>(
    (event) => {
      if (!isOpen) {
        comboboxRef?.current?.select();
        setIsOpen(true);
      }
      onClick?.(event);
    },
    [isOpen, onClick],
  );

  const { floatingStyles, refs, update } = useFloating<HTMLElement>({
    open: isOpen,
    placement: 'bottom',
    strategy: 'fixed',
    middleware: [
      offset({ mainAxis: 4, crossAxis: 0 }),
      shift({ padding: boundaryPadding }),
      flip({
        padding: boundaryPadding,
        fallbackPlacements: multiple ? [] : ['top'],
      }),
      floatingSize(() => ({
        ...sizeOptions,
        boundary:
          typeof window !== 'undefined'
            ? {
                x: 0,
                y: 0,
                width: window.innerWidth,
                height: window.innerHeight,
              }
            : undefined,
      })),
    ],
    whileElementsMounted: autoUpdate,
  });

  useEffect(() => {
    setSupportsPopover(
      typeof HTMLElement !== 'undefined' &&
        typeof HTMLElement.prototype.showPopover === 'function',
    );
  }, []);

  useEffect(() => {
    // show the popover once the results have mounted.
    if (
      supportsPopover &&
      isOpen &&
      !popoverRef.current?.matches(':popover-open')
    ) {
      popoverRef.current?.showPopover();
    }
  }, [isOpen, supportsPopover]);

  useEffect(() => {
    if (!multiple) {
      setSearchText(selectedLabel);
      if (isImmersive) {
        setPresentationFieldValue(selectedLabel);
      }
    }
  }, [multiple, selectedLabel, isImmersive]);

  const onOptionClick = useCallback(
    (selectedValue: AutocompleteInputOption) => {
      if (multiple) {
        debouncedSearch.cancel();
        setSearchText('');
        // put focus back on the input field after selection
        comboboxRef.current?.focus({ preventScroll: true });
      } else {
        closeResults();
      }
      onChangeRef.current(selectedValue);
    },
    [onChangeRef, closeResults, debouncedSearch, multiple],
  );

  const onTagRemove = useCallback(
    (tagValue: AutocompleteInputOption) => {
      onChange(tagValue);
      comboboxRef.current?.focus({ preventScroll: true });
    },
    [onChange],
  );

  const onComboboxKeyDown: KeyboardEventHandler<HTMLInputElement> = useCallback(
    (event) => {
      onKeyDown?.(event);
      if (isLoading) {
        if (isEnter(event)) {
          // prevents submitting a form while the component is loading.
          event.preventDefault();
        }
        return;
      }
      if (isOpen) {
        if (isArrowDown(event) || isArrowUp(event)) {
          event.preventDefault();

          if (totalOptions === 0) {
            return;
          }

          if (activeIndex === undefined) {
            setActiveOption(isArrowDown(event) ? 0 : totalOptions - 1);
          } else {
            setActiveOption(
              (activeIndex + totalOptions + (isArrowDown(event) ? 1 : -1)) %
                totalOptions,
            );
          }
        }
        if (isEnter(event)) {
          event.preventDefault();
          event.stopPropagation();
          if (activeIndex !== undefined) {
            // the new option is rendered after the provided options
            onOptionClick(
              getOptionByValue(
                options,
                optionValues[activeIndex] ?? searchText,
              ),
            );
          } else if (allowNewItems && searchText !== '') {
            onOptionClick({
              value: searchText,
              label: searchText,
            });
          }
          if (activeIndex === undefined || !searchText) {
            closeResults();
          }
        }
        if (
          isBackspace(event) &&
          !searchText &&
          Array.isArray(value) &&
          value.length > 0
        ) {
          // if the search text is empty and the user presses backspace,
          // remove the last selected value
          onChange(value[value.length - 1]);
        }
      } else if (isArrowDown(event) || isArrowUp(event)) {
        // prevents scrolling
        event.preventDefault();
        setIsOpen(true);
        setActiveOption(0);
      }
    },
    [
      isOpen,
      activeIndex,
      totalOptions,
      isLoading,
      onKeyDown,
      onChange,
      optionValues,
      onOptionClick,
      searchText,
      options,
      allowNewItems,
      value,
      closeResults,
    ],
  );

  // biome-ignore lint/correctness/useExhaustiveDependencies: we need to update the floating element styles if the options length changes
  useEffect(() => {
    if (isOpen) {
      if (isMobile && hasTouch) {
        comboboxRef.current?.focus({ preventScroll: true });
      }
      update();
    }
  }, [isOpen, update, options.length, value]);

  useEscapeKey(closeResults, isOpen);

  useEffect(() => {
    // if readOnly or disabled props become truthy, close the list box
    if ((readOnly || disabled) && isOpen) {
      closeResults();
    }
  }, [readOnly, disabled, isOpen, closeResults]);

  useEffect(() => {
    function closeOnFocusOut(event: FocusEvent) {
      const nextTarget = event.relatedTarget as Node | null;
      const isFocusInside =
        inputWrapperRef.current?.contains(nextTarget) ||
        refs.floating.current?.contains(nextTarget) ||
        resultsRef.current?.contains(nextTarget);
      if (!isFocusInside) {
        closeResults();
      }
    }
    wrapperRef?.current?.addEventListener('focusout', closeOnFocusOut);
    return () => {
      wrapperRef?.current?.removeEventListener('focusout', closeOnFocusOut);
    };
  }, [closeResults, refs.floating]);

  const activeDescendant =
    isOpen && activeIndex !== undefined
      ? `option-${autocompleteId}-${activeIndex}`
      : undefined;

  const noResults = useMemo(
    () =>
      isString(noResultsMessage) || !noResultsMessage ? (
        <Body className={classes['no-results']}>
          {noResultsMessage ?? defaultNoResultsMessage}
        </Body>
      ) : (
        noResultsMessage
      ),
    [noResultsMessage, defaultNoResultsMessage],
  );

  const results =
    searchText || options.length ? (
      <Results
        listboxId={listboxId}
        ref={resultsRef}
        isLoading={isLoading}
        isLoadingMore={isLoadingMore}
        options={options}
        loadingLabel={loadingLabel}
        noResultsMessage={noResults}
        value={value}
        onOptionClick={onOptionClick}
        label={label}
        loadMoreLabel={loadMoreLabel}
        activeOption={activeIndex}
        loadMore={loadMore}
        action={action}
        optionIdPrefix={autocompleteId}
        allowNewItems={allowNewItems}
        searchText={searchText}
        resultsSummary={`${optionValues.length} ${resultsFound}.`}
        isImmersive={isImmersive}
        aria-setsize={ariaSetSize}
        multiple={multiple}
      />
    ) : null;

  const comboboxProps = {
    ...props,
    label,
    size,
    'data-id': autocompleteId,
    clearLabel,
    value: !Array.isArray(value) && !isOpen ? (value?.label ?? '') : searchText,
    onChange: onComboboxChange,
    onClear: onClear && !multiple ? onComboboxClear : undefined,
    onKeyDown: onComboboxKeyDown,
    role: 'combobox',
    'aria-controls': listboxId,
    autoComplete: 'off',
    'aria-autocomplete': 'list' as const,
    'aria-activedescendant': activeDescendant,
    onClick: !readOnly && !disabled ? onComboboxClick : onClick,
    readOnly,
    disabled,
    tags: Array.isArray(value) ? value : undefined,
    onTagRemove,
    isOpen,
    moreResults,
    removeTagButtonLabel,
    prefixValue: Array.isArray(value) ? undefined : value?.value,
  };

  const immersiveRef = useMemo(
    () => applyMultipleRefs(ref, presentationFieldRef),
    [ref],
  );

  const componentRef = useMemo(
    () => applyMultipleRefs(ref, comboboxRef),
    [ref],
  );

  const resultsWrapperRef = useMemo(
    () => applyMultipleRefs(refs.setFloating, popoverRef),
    [refs.setFloating],
  );

  if (isImmersive) {
    return (
      <>
        <ComboboxInput
          {...props}
          prefixValue={Array.isArray(value) ? undefined : value?.value}
          inputClassName={props.inputClassName}
          label={label}
          size={size}
          ref={immersiveRef}
          onClick={readOnly || disabled ? undefined : onPresentationFieldClick}
          value={presentationFieldValue}
          onKeyDown={onPresentationFieldKeyDown}
          aria-haspopup="dialog"
          aria-expanded={isOpen}
          onClear={onClear && !multiple ? onPresentationFieldClear : undefined}
          moreResults={moreResults}
          removeTagButtonLabel={removeTagButtonLabel}
          clearLabel={clearLabel}
          readOnly={readOnly}
          disabled={disabled}
          tags={Array.isArray(value) ? value : undefined}
          onTagRemove={onTagRemove}
          isOpen={false}
        />
        <Modal
          open={isOpen}
          className={classes.modal}
          contentClassName={classes['modal-content']}
          onClose={closeResults}
        >
          <div ref={inputWrapperRef} className={classes['modal-input']}>
            <ComboboxInput
              ref={comboboxRef}
              {...comboboxProps}
              inputClassName={classes.input}
              aria-expanded={true}
            />
          </div>
          {results}
        </Modal>
      </>
    );
  }

  if (embedded) {
    return (
      <div ref={wrapperRef}>
        <div ref={inputWrapperRef}>
          <ComboboxInput
            ref={componentRef}
            comboboxRef={refs.setReference}
            inputClassName={props.inputClassName}
            aria-expanded={isOpen}
            aria-haspopup="listbox"
            {...comboboxProps}
          />
        </div>
        {isOpen && results}
      </div>
    );
  }

  return (
    <div ref={wrapperRef}>
      <div ref={inputWrapperRef}>
        <ComboboxInput
          ref={componentRef}
          comboboxRef={refs.setReference}
          inputClassName={props.inputClassName}
          aria-expanded={isOpen}
          aria-haspopup="listbox"
          {...comboboxProps}
        />
      </div>
      {isOpen && (
        <div
          className={clsx(sharedClasses.elevatedSurface, classes.results)}
          ref={resultsWrapperRef}
          style={floatingStyles}
          // Prevents browsers from making the scrollable container a tab stop.
          tabIndex={-1}
          popover={supportsPopover ? 'manual' : undefined}
        >
          {results}
        </div>
      )}
    </div>
  );
}
