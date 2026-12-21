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

import type { FC } from 'react';
import { Download, type IconProps } from '@sumup-oss/icons';
import { describe, expect, it, vi } from 'vitest';

import {
  render,
  screen,
  userEvent,
  type RenderFn,
} from '../../../util/test-utils.js';
import type { ClickEvent } from '../../../types/events.js';

import { ActionMenuItem, type ActionMenuItemProps } from './ActionMenuItem.js';

declare const process: {
  env: { NODE_ENV: string };
};

describe('ActionMenuItem', () => {
  function renderActionMenuItem<T>(
    renderFn: RenderFn<T>,
    props: ActionMenuItemProps,
  ) {
    return renderFn(<ActionMenuItem {...props} />);
  }

  const baseProps = {
    children: 'ActionMenuItem',
    icon: Download as FC<IconProps>,
  };

  describe('Styles', () => {
    it('should render as Link when an href (and onClick) is passed', () => {
      const props = {
        ...baseProps,
        href: 'https://sumup.com',
        onClick: vi.fn(),
      };
      const { container } = renderActionMenuItem(render, props);
      const anchorEl = container.querySelector('a');
      expect(anchorEl).toBeVisible();
    });

    it('should render as a `button` when an onClick is passed', () => {
      const props = { ...baseProps, onClick: vi.fn() };
      const { container } = renderActionMenuItem(render, props);
      const buttonEl = container.querySelector('button');
      expect(buttonEl).toBeVisible();
    });
  });

  describe('Logic', () => {
    it('should call onClick when rendered as Link', async () => {
      const props = {
        ...baseProps,
        href: 'https://sumup.com',
        onClick: vi.fn((event: ClickEvent) => {
          event.preventDefault();
        }),
      };
      const { container } = renderActionMenuItem(render, props);
      const anchorEl = container.querySelector('a');
      if (anchorEl) {
        await userEvent.click(anchorEl);
      }
      expect(props.onClick).toHaveBeenCalledTimes(1);
    });

    it('should render with an accessible description when target="_blank" and externalLabel are passed', () => {
      const props = {
        ...baseProps,
        href: 'https://sumup.com',
        target: '_blank',
        externalLabel: 'Opens in a new tab',
      };
      renderActionMenuItem(render, props);

      expect(screen.getByRole('link')).toHaveAccessibleDescription(
        'Opens in a new tab',
      );
    });

    it('should render with an accessible description when rel="external" and externalLabel are passed', () => {
      const props = {
        ...baseProps,
        href: 'https://sumup.com',
        rel: 'external',
        externalLabel: 'External link',
      };
      renderActionMenuItem(render, props);

      expect(screen.getByRole('link')).toHaveAccessibleDescription(
        'External link',
      );
    });

    it('should not render an external label description for non-external links', () => {
      const props = {
        ...baseProps,
        href: 'https://sumup.com',
        externalLabel: 'Opens in a new tab',
      };
      renderActionMenuItem(render, props);

      expect(screen.getByRole('link')).not.toHaveAccessibleDescription();
    });

    it('should combine externalLabel with a custom aria-describedby', () => {
      render(
        <>
          <span id="custom-description">Additional info</span>
          <ActionMenuItem
            {...baseProps}
            href="https://sumup.com"
            target="_blank"
            externalLabel="Opens in a new tab"
            aria-describedby="custom-description"
          />
        </>,
      );

      expect(screen.getByRole('link')).toHaveAccessibleDescription(
        'Opens in a new tab Additional info',
      );
    });

    it('should throw an AccessibilityError when it has an external link without externalLabel', () => {
      // Silence the console.error output and switch to development mode to throw the error
      vi.spyOn(console, 'error').mockImplementation(() => undefined);
      process.env.NODE_ENV = 'development';

      expect(() =>
        renderActionMenuItem(render, {
          ...baseProps,
          href: 'https://sumup.com',
          rel: 'external',
        }),
      ).toThrow(
        expect.objectContaining({
          message: expect.stringContaining(
            '[ActionMenuItem] An external link is missing an alternative text',
          ),
        }),
      );
      process.env.NODE_ENV = 'test';
      vi.restoreAllMocks();
    });
  });
});
