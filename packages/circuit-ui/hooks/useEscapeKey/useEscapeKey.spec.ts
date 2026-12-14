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

import { renderHook, userEvent } from '../../util/test-utils.js';

import { useEscapeKey } from './useEscapeKey.js';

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

  describe('with a container', () => {
    function createElement(parent: Element = document.body) {
      const element = document.createElement('button');
      parent.appendChild(element);
      return element;
    }

    afterEach(() => {
      document.body.innerHTML = '';
    });

    it('should call the callback when the focus is inside the container', async () => {
      const callback = vi.fn();
      const container = createElement();
      renderHook(() =>
        useEscapeKey(callback, true, { container: { current: container } }),
      );

      container.focus();
      await userEvent.keyboard('{Escape}');

      expect(callback).toHaveBeenCalledTimes(1);
    });

    it('should not call the callback when the focus is outside the container', async () => {
      const callback = vi.fn();
      const container = createElement();
      const outside = createElement();
      renderHook(() =>
        useEscapeKey(callback, true, { container: { current: container } }),
      );

      outside.focus();
      await userEvent.keyboard('{Escape}');

      expect(callback).not.toHaveBeenCalled();
    });

    it('should not call the callback when a nested component has handled the key', async () => {
      const parentCallback = vi.fn();
      const parent = document.createElement('div');
      document.body.appendChild(parent);
      const child = createElement(parent);
      renderHook(() =>
        useEscapeKey(parentCallback, true, { container: { current: parent } }),
      );
      renderHook(() =>
        useEscapeKey((event) => event.preventDefault(), true, {
          container: { current: child },
        }),
      );

      child.focus();
      await userEvent.keyboard('{Escape}');

      expect(parentCallback).not.toHaveBeenCalled();
    });

    it('should not listen on the document when the container is not mounted', async () => {
      const callback = vi.fn();
      renderHook(() =>
        useEscapeKey(callback, true, { container: { current: null } }),
      );

      await userEvent.keyboard('{Escape}');

      expect(callback).not.toHaveBeenCalled();
    });
  });
});
