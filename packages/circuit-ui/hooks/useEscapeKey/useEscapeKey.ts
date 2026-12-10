/**
 * Copyright 2021, SumUp Ltd.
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
  createContext,
  useContext,
  useEffect,
  useRef,
  type RefObject,
} from 'react';

import { isEscape } from '../../util/key-codes.js';

import { useLatest } from '../useLatest/useLatest.js';

type Containers =
  | RefObject<HTMLElement | null>
  | RefObject<HTMLElement | null>[];

type UseEscapeKeyOptions = {
  /**
   * The component's elements, including the element that opens it. The
   * callback is only called while the focus is inside one of them. Components
   * whose elements are nested are dismissed one at a time, topmost first.
   * Without containers, the callback is called regardless of the focus.
   */
  containers?: Containers;
  /**
   * Whether to prevent the key's default action, so that the native dialogs
   * that the component is nested in don't close. Disable it to let the browser handle the close
   * request of a native modal dialog. Default: `true`.
   */
  preventDefault?: boolean;
  /**
   * Whether the rest of the page is inert while the component is open, as for
   * modal dialogs. It receives the key regardless of the focus. Default:
   * `false`.
   */
  modal?: boolean;
};

type Entry = {
  callback: RefObject<(event: KeyboardEvent) => void>;
  options: RefObject<UseEscapeKeyOptions>;
  group: RefObject<object | null>;
};

/**
 * An entry with the elements that its containers currently point to.
 */
type ResolvedEntry = {
  entry: Entry;
  elements: HTMLElement[];
};

/**
 * Components that aren't nested in the DOM, such as the side panels that a
 * provider renders next to each other, are stacked when they are rendered in
 * the same group. Use the `EscapeKeyGroup` component to create one.
 */
export const EscapeKeyGroupContext = createContext<object | null>(null);

/**
 * The active hooks in the order they were activated.
 */
const entries: Entry[] = [];

function resolve(entry: Entry): ResolvedEntry {
  const { containers = [] } = entry.options.current;
  const refs = Array.isArray(containers) ? containers : [containers];
  const elements = refs
    .map((ref) => ref.current)
    .filter((element): element is HTMLElement => element !== null);
  return { entry, elements };
}

function isStackedWith(a: ResolvedEntry, b: ResolvedEntry): boolean {
  const group = a.entry.group.current;
  if (group !== null && group === b.entry.group.current) {
    return true;
  }
  return a.elements.some((elementA) =>
    b.elements.some(
      (elementB) => elementA.contains(elementB) || elementB.contains(elementA),
    ),
  );
}

/**
 * Entries are stacked when their elements are nested or when they are rendered
 * in the same group. Every other entry makes a stack by itself. Each stack is
 * ordered by activation, so its last entry is the topmost one.
 */
function getStacks(resolvedEntries: ResolvedEntry[]): ResolvedEntry[][] {
  let stacks: ResolvedEntry[][] = [];

  resolvedEntries.forEach((current) => {
    const relatedStacks = stacks.filter((stack) =>
      stack.some((other) => isStackedWith(current, other)),
    );
    const mergedStack = relatedStacks
      .flat()
      .sort((a, b) => resolvedEntries.indexOf(a) - resolvedEntries.indexOf(b));
    stacks = [
      ...stacks.filter((stack) => !relatedStacks.includes(stack)),
      [...mergedStack, current],
    ];
  });

  return stacks;
}

/**
 * A stack receives the escape key when the focus is inside any of its
 * entries, or when one of them doesn't depend on the focus.
 */
function hasFocus(stack: ResolvedEntry[], path: EventTarget[]): boolean {
  return stack.some(({ entry, elements }) => {
    const { containers, modal } = entry.options.current;
    if (modal || !containers) {
      return true;
    }
    return elements.some((element) => path.includes(element));
  });
}

function handleKeyDown(event: KeyboardEvent) {
  if (!isEscape(event) || event.isComposing) {
    return;
  }

  const path = event.composedPath();
  const stacks = getStacks(entries.map(resolve));
  const focusedStacks = stacks.filter((stack) => hasFocus(stack, path));
  // When the focus is outside of every stack, the escape key goes to the
  // stack that was activated last, which is always the last one.
  const receivingStacks =
    focusedStacks.length > 0 ? focusedStacks : stacks.slice(-1);
  const topmostEntries = receivingStacks.map(
    (stack) => stack[stack.length - 1].entry,
  );

  const shouldPreventDefault = topmostEntries.some(
    (entry) => entry.options.current.preventDefault !== false,
  );
  if (shouldPreventDefault) {
    // Prevents native dialogs from closing as well.
    event.preventDefault();
  }

  topmostEntries.forEach((entry) => {
    entry.callback.current(event);
  });
}

function register(entry: Entry) {
  if (entries.length === 0) {
    document.addEventListener('keydown', handleKeyDown);
  }
  entries.push(entry);
}

function unregister(entry: Entry) {
  const index = entries.indexOf(entry);
  if (index !== -1) {
    entries.splice(index, 1);
  }
  if (entries.length === 0) {
    document.removeEventListener('keydown', handleKeyDown);
  }
}

/**
 * Calls a function when the escape key is pressed while the focus is inside
 * the component, or while the focus is outside of every component and this
 * one was activated most recently. Nested components, such as a tooltip in a
 * modal, are dismissed one at a time, starting with the most recently
 * activated one.
 * Pass a no-op callback to block the escape key from reaching the components
 * that it is nested in. Deactivate it when not used to improve performance.
 */
export function useEscapeKey(
  callback: (event: KeyboardEvent) => void,
  active = true,
  options: UseEscapeKeyOptions = {},
): void {
  const groupRef = useLatest(useContext(EscapeKeyGroupContext));
  const callbackRef = useLatest(callback);
  const optionsRef = useLatest(options);
  const entry = useRef<Entry>({
    callback: callbackRef,
    options: optionsRef,
    group: groupRef,
  });

  useEffect(() => {
    if (!active) {
      return undefined;
    }
    const { current } = entry;
    register(current);
    return () => {
      unregister(current);
    };
  }, [active]);
}
