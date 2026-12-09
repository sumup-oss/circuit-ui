/**
 * Copyright 2019, SumUp Ltd.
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

import { afterEach, describe, expect, it, vi } from 'vitest';
import { createElement as createElementReact, type ReactNode } from 'react';

import { fireEvent, renderHook, userEvent } from '../../util/test-utils.js';

import { EscapeKeyGroupContext, useEscapeKey } from './useEscapeKey.js';

describe('useEscapeKey', () => {
  it('should call the callback when the escape key is pressed', async () => {
    const callback = vi.fn();
    renderHook(() => useEscapeKey(callback));

    await userEvent.keyboard('{Escape}');

    expect(callback).toHaveBeenCalledTimes(1);
  });

  it('should not call the callback when the hook is inactive', async () => {
    const callback = vi.fn();
    renderHook(() => useEscapeKey(callback, false));

    await userEvent.keyboard('{Escape}');

    expect(callback).not.toHaveBeenCalled();
  });

  it('should call the callbacks of unrelated components independently', async () => {
    const first = vi.fn();
    const second = vi.fn();
    renderHook(() => useEscapeKey(first));
    renderHook(() => useEscapeKey(second));

    await userEvent.keyboard('{Escape}');

    expect(first).toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenCalledTimes(1);
  });

  it("should prevent the key's default action", () => {
    renderHook(() => useEscapeKey(vi.fn()));

    const isNotPrevented = fireEvent.keyDown(document.body, { key: 'Escape' });

    expect(isNotPrevented).toBe(false);
  });

  it("should not prevent the key's default action when disabled", () => {
    const callback = vi.fn();
    renderHook(() => useEscapeKey(callback, true, { preventDefault: false }));

    const isNotPrevented = fireEvent.keyDown(document.body, { key: 'Escape' });

    expect(isNotPrevented).toBe(true);
    expect(callback).toHaveBeenCalledTimes(1);
  });

  describe('with containers', () => {
    function createElement(parent: HTMLElement = document.body) {
      const element = document.createElement('div');
      element.tabIndex = 0;
      parent.appendChild(element);
      return element;
    }

    afterEach(() => {
      document.body.innerHTML = '';
    });

    it('should call the callback when the focus is inside a container', async () => {
      const callback = vi.fn();
      const element = createElement();
      renderHook(() =>
        useEscapeKey(callback, true, { containers: { current: element } }),
      );

      element.focus();
      await userEvent.keyboard('{Escape}');

      expect(callback).toHaveBeenCalledTimes(1);
    });

    it('should only call the most recently activated callback when the focus is outside all containers', async () => {
      const firstCallback = vi.fn();
      const secondCallback = vi.fn();
      const first = createElement();
      const second = createElement();
      const outside = createElement();
      renderHook(() =>
        useEscapeKey(firstCallback, true, { containers: { current: first } }),
      );
      renderHook(() =>
        useEscapeKey(secondCallback, true, { containers: { current: second } }),
      );

      outside.focus();
      await userEvent.keyboard('{Escape}');

      expect(firstCallback).not.toHaveBeenCalled();
      expect(secondCallback).toHaveBeenCalledTimes(1);
    });

    it('should call the callbacks of components that are not nested independently', async () => {
      const firstCallback = vi.fn();
      const secondCallback = vi.fn();
      const first = createElement();
      const second = createElement();
      renderHook(() =>
        useEscapeKey(firstCallback, true, { containers: { current: first } }),
      );
      renderHook(() =>
        useEscapeKey(secondCallback, true, { containers: { current: second } }),
      );

      first.focus();
      await userEvent.keyboard('{Escape}');

      expect(firstCallback).toHaveBeenCalledTimes(1);
      expect(secondCallback).not.toHaveBeenCalled();
    });

    it('should only call the most recently activated callback of nested components', async () => {
      const parentCallback = vi.fn();
      const childCallback = vi.fn();
      const parent = createElement();
      const child = createElement(parent);
      renderHook(() =>
        useEscapeKey(parentCallback, true, { containers: { current: parent } }),
      );
      renderHook(() =>
        useEscapeKey(childCallback, true, { containers: { current: child } }),
      );

      child.focus();
      await userEvent.keyboard('{Escape}');

      expect(childCallback).toHaveBeenCalledTimes(1);
      expect(parentCallback).not.toHaveBeenCalled();
    });

    it('should call the callbacks of nested components one at a time as they are deactivated', async () => {
      const parentCallback = vi.fn();
      const childCallback = vi.fn();
      const parent = createElement();
      const child = createElement(parent);
      renderHook(() =>
        useEscapeKey(parentCallback, true, { containers: { current: parent } }),
      );
      const { unmount } = renderHook(() =>
        useEscapeKey(childCallback, true, { containers: { current: child } }),
      );

      child.focus();
      await userEvent.keyboard('{Escape}');
      unmount();
      await userEvent.keyboard('{Escape}');

      expect(childCallback).toHaveBeenCalledTimes(1);
      expect(parentCallback).toHaveBeenCalledTimes(1);
    });

    it('should call the topmost callback when the focus is in any element of the stack', async () => {
      const parentCallback = vi.fn();
      const childCallback = vi.fn();
      const parent = createElement();
      const child = createElement(parent);
      renderHook(() =>
        useEscapeKey(parentCallback, true, { containers: { current: parent } }),
      );
      renderHook(() =>
        useEscapeKey(childCallback, true, { containers: { current: child } }),
      );

      parent.focus();
      await userEvent.keyboard('{Escape}');

      expect(childCallback).toHaveBeenCalledTimes(1);
      expect(parentCallback).not.toHaveBeenCalled();
    });

    it('should block the nested components beneath when the topmost callback is a no-op', async () => {
      const parentCallback = vi.fn();
      const parent = createElement();
      const child = createElement(parent);
      renderHook(() =>
        useEscapeKey(parentCallback, true, { containers: { current: parent } }),
      );
      renderHook(() =>
        useEscapeKey(() => {}, true, { containers: { current: child } }),
      );

      child.focus();
      await userEvent.keyboard('{Escape}');

      expect(parentCallback).not.toHaveBeenCalled();
    });

    it('should not call a modal component outside of the focus of the stack of another component', async () => {
      const panelCallback = vi.fn();
      const modalCallback = vi.fn();
      const panel = createElement();
      const modal = createElement();
      renderHook(() =>
        useEscapeKey(panelCallback, true, { containers: { current: panel } }),
      );
      renderHook(() =>
        useEscapeKey(modalCallback, true, {
          containers: { current: modal },
          modal: true,
        }),
      );

      modal.focus();
      await userEvent.keyboard('{Escape}');

      expect(modalCallback).toHaveBeenCalledTimes(1);
      expect(panelCallback).not.toHaveBeenCalled();
    });

    it('should call a modal component when the focus is on the body', async () => {
      const callback = vi.fn();
      const modal = createElement();
      renderHook(() =>
        useEscapeKey(callback, true, {
          containers: { current: modal },
          modal: true,
        }),
      );

      await userEvent.keyboard('{Escape}');

      expect(callback).toHaveBeenCalledTimes(1);
    });

    it('should not prevent the default action of a nested component beneath a stack that leaves it to the browser', () => {
      const parentCallback = vi.fn();
      const topmost = vi.fn();
      const parent = createElement();
      const child = createElement(parent);
      renderHook(() =>
        useEscapeKey(parentCallback, true, { containers: { current: parent } }),
      );
      renderHook(() =>
        useEscapeKey(topmost, true, {
          containers: { current: child },
          preventDefault: false,
        }),
      );

      child.focus();
      const isNotPrevented = fireEvent.keyDown(child, { key: 'Escape' });

      expect(isNotPrevented).toBe(true);
      expect(topmost).toHaveBeenCalledTimes(1);
      expect(parentCallback).not.toHaveBeenCalled();
    });

    it('should stack components in the same group even if they are not nested', async () => {
      const firstCallback = vi.fn();
      const secondCallback = vi.fn();
      const first = createElement();
      const second = createElement();
      const group = {};
      const wrapper = ({ children }: { children: ReactNode }) =>
        createElementReact(
          EscapeKeyGroupContext.Provider,
          { value: group },
          children,
        );
      renderHook(
        () =>
          useEscapeKey(firstCallback, true, { containers: { current: first } }),
        { wrapper },
      );
      renderHook(
        () =>
          useEscapeKey(secondCallback, true, {
            containers: { current: second },
          }),
        { wrapper },
      );

      first.focus();
      await userEvent.keyboard('{Escape}');

      expect(secondCallback).toHaveBeenCalledTimes(1);
      expect(firstCallback).not.toHaveBeenCalled();
    });
  });
});
