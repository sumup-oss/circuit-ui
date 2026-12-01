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

import { fireEvent, renderHook, userEvent } from '../../util/test-utils.js';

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

  it('should only call the most recently activated callback', async () => {
    const first = vi.fn();
    const second = vi.fn();
    renderHook(() => useEscapeKey(first));
    renderHook(() => useEscapeKey(second));

    await userEvent.keyboard('{Escape}');

    expect(second).toHaveBeenCalledTimes(1);
    expect(first).not.toHaveBeenCalled();
  });

  it('should call the callbacks one at a time as they are deactivated', async () => {
    const first = vi.fn();
    const second = vi.fn();
    renderHook(() => useEscapeKey(first));
    const { unmount } = renderHook(() => useEscapeKey(second));

    await userEvent.keyboard('{Escape}');
    unmount();
    await userEvent.keyboard('{Escape}');

    expect(second).toHaveBeenCalledTimes(1);
    expect(first).toHaveBeenCalledTimes(1);
  });

  it('should keep its position in the stack when the callback changes', async () => {
    const first = vi.fn();
    const second = vi.fn();
    const { rerender } = renderHook(({ cb }) => useEscapeKey(cb), {
      initialProps: { cb: first },
    });
    renderHook(() => useEscapeKey(second));

    rerender({ cb: vi.fn() });
    await userEvent.keyboard('{Escape}');

    expect(second).toHaveBeenCalledTimes(1);
  });

  it('should block the components beneath when the callback is a no-op', async () => {
    const callback = vi.fn();
    renderHook(() => useEscapeKey(callback));
    renderHook(() => useEscapeKey(() => {}));

    await userEvent.keyboard('{Escape}');

    expect(callback).not.toHaveBeenCalled();
  });

  it("should prevent the key's default action", () => {
    renderHook(() => useEscapeKey(vi.fn()));

    const isNotPrevented = fireEvent.keyDown(document.body, { key: 'Escape' });

    expect(isNotPrevented).toBe(false);
  });

  it("should not prevent the key's default action when disabled, but still block the components beneath", () => {
    const callback = vi.fn();
    const topmost = vi.fn();
    renderHook(() => useEscapeKey(callback));
    renderHook(() => useEscapeKey(topmost, true, { preventDefault: false }));

    const isNotPrevented = fireEvent.keyDown(document.body, { key: 'Escape' });

    expect(isNotPrevented).toBe(true);
    expect(topmost).toHaveBeenCalledTimes(1);
    expect(callback).not.toHaveBeenCalled();
  });

  describe('with containers', () => {
    function createButton() {
      const button = document.createElement('button');
      document.body.appendChild(button);
      return button;
    }

    afterEach(() => {
      document.body.innerHTML = '';
    });

    it('should call the callback when the focus is inside a container', async () => {
      const callback = vi.fn();
      const button = createButton();
      renderHook(() =>
        useEscapeKey(callback, true, { containers: { current: button } }),
      );

      button.focus();
      await userEvent.keyboard('{Escape}');

      expect(callback).toHaveBeenCalledTimes(1);
    });

    it('should not call any callback when the focus is outside the topmost one', async () => {
      const first = vi.fn();
      const second = vi.fn();
      const inside = createButton();
      const outside = createButton();
      renderHook(() => useEscapeKey(first));
      renderHook(() =>
        useEscapeKey(second, true, { containers: [{ current: inside }] }),
      );

      outside.focus();
      await userEvent.keyboard('{Escape}');

      expect(first).not.toHaveBeenCalled();
      expect(second).not.toHaveBeenCalled();
    });
  });
});
