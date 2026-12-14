/**
 * Copyright 2022, SumUp Ltd.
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

import { describe, expect, it, type Mock, vi, afterEach } from 'vitest';

import {
  render,
  userEvent,
  axe,
  waitFor,
  screen,
  act,
} from '../../util/test-utils.js';
import { useMedia } from '../../hooks/useMedia/index.js';
import { Modal } from '../Modal/index.js';

import { SidePanel, type SidePanelProps } from './SidePanel.js';

vi.mock('../../hooks/useMedia/useMedia.js');

describe('SidePanel', () => {
  const closeButtonLabel = 'Close';
  const baseProps: SidePanelProps = {
    backButtonLabel: 'Back',
    children: () => <p data-testid="children">Side panel content</p>,
    closeButtonLabel,
    headline: 'Side panel title',
    onBack: undefined,
    onClose: () => {},
    // Keep the modal opened by setting the Dialog open prop.
    // Usually this is controlled by the SidePanelProvider.
    open: true,
  };

  afterEach(() => {
    vi.restoreAllMocks();
  });

  const renderComponent = (props: Partial<SidePanelProps> = {}) =>
    render(<SidePanel {...baseProps} {...props} />);

  it('should render the side panel', () => {
    renderComponent();
    expect(screen.getByRole<HTMLDialogElement>('dialog')).toBeVisible();
  });

  it('should render the children render prop', () => {
    renderComponent();
    expect(screen.getByTestId('children')).toHaveTextContent(
      'Side panel content',
    );
  });

  it('should render the header', () => {
    renderComponent();
    expect(screen.getByText(baseProps.headline)).toBeVisible();
  });

  it('should call the onClose callback from the close button', async () => {
    const onClose = vi.fn();
    renderComponent({ onClose });

    await userEvent.click(
      screen.getByRole('button', { name: closeButtonLabel }),
    );

    expect(onClose).toHaveBeenCalled();
  });

  it('should call the onClose callback from the onClose render prop', async () => {
    const onClose = vi.fn();
    renderComponent({
      children: ({ onClose: onCloseRenderProp }) => (
        <button data-testid="close" type="button" onClick={onCloseRenderProp}>
          Close
        </button>
      ),
      onClose,
    });

    await userEvent.click(screen.getByTestId('close'));

    expect(onClose).toHaveBeenCalled();
  });

  it('should not call the onClose callback when Esc is pressed and preventEscapeKeyClose is true', async () => {
    const onClose = vi.fn();
    renderComponent({
      onClose,
      preventEscapeKeyClose: true,
      children: <button type="button">Inside panel</button>,
    });

    act(() => {
      screen.getByRole('button', { name: 'Inside panel' }).focus();
    });
    await userEvent.keyboard('{Escape}');

    expect(onClose).not.toHaveBeenCalled();
  });

  it('should only close the tooltip of the focused button on the first Esc press', async () => {
    const onClose = vi.fn();
    renderComponent({ onClose });

    const closeButton = screen.getByRole('button', { name: 'Close' });
    act(() => {
      closeButton.focus();
    });
    expect(screen.getByRole('tooltip')).toHaveAttribute('data-state', 'open');

    await userEvent.keyboard('{Escape}');

    expect(screen.getByRole('tooltip', { hidden: true })).toHaveAttribute(
      'data-state',
      'closed',
    );
    expect(onClose).not.toHaveBeenCalled();
  });

  it('should call the onClose callback when Esc is pressed', async () => {
    const onClose = vi.fn();
    renderComponent({ onClose });

    const sidePanel = screen.getByRole('button', { name: 'Close' });

    await waitFor(() => expect(sidePanel).toBeVisible());

    act(() => {
      sidePanel.focus();
    });
    // The first escape key press dismisses the tooltip of the focused button
    await userEvent.keyboard('{Escape}');
    await userEvent.keyboard('{Escape}');

    await waitFor(() => expect(onClose).toHaveBeenCalled());
  });

  it.each([
    ['can be closed', false],
    ['cannot be closed', true],
  ])('should not call the onClose callback when Esc is pressed inside a nested modal that %s', async (_, preventClose) => {
    const onClose = vi.fn();
    renderComponent({
      onClose,
      children: (
        <Modal
          open
          preventClose={preventClose}
          onClose={vi.fn()}
          closeButtonLabel="Close modal"
          aria-label="Nested modal"
        >
          <button type="button">Inside modal</button>
        </Modal>
      ),
    });

    act(() => {
      screen
        .getByRole('button', { name: 'Inside modal', hidden: true })
        .focus();
    });
    await userEvent.keyboard('{Escape}');

    expect(onClose).not.toHaveBeenCalled();
  });

  describe('when the panel is not stacked', () => {
    it('should not show the back button', () => {
      renderComponent();

      expect(
        screen.queryByRole('button', {
          name: baseProps.backButtonLabel as string,
        }),
      ).toBeNull();
    });
  });

  describe('when the panel is stacked', () => {
    it('should show the back button', () => {
      const onBack = vi.fn();
      renderComponent({ onBack });

      expect(
        screen.getByRole('button', {
          name: baseProps.backButtonLabel as string,
        }),
      ).toBeVisible();
    });

    it('should call the onBack callback from the back button', async () => {
      const onBack = vi.fn();
      renderComponent({ onBack });

      await userEvent.click(
        screen.getByRole('button', {
          name: baseProps.backButtonLabel as string,
        }),
      );

      expect(onBack).toHaveBeenCalled();
    });

    it('should call the onBack callback from the onBack render prop', async () => {
      const onBack = vi.fn();
      renderComponent({
        children: ({ onBack: onBackRenderProp }) => (
          <button data-testid="back" type="button" onClick={onBackRenderProp}>
            Back
          </button>
        ),
        onBack,
      });

      await userEvent.click(screen.getByTestId('back'));

      expect(onBack).toHaveBeenCalled();
    });

    it('should call the onBack callback when Esc is pressed', async () => {
      const onBack = vi.fn();
      renderComponent({ onBack });

      act(() => {
        screen.getByRole('button', { name: 'Back', hidden: true }).focus();
      });
      // The first escape key press dismisses the tooltip of the focused button
      await userEvent.keyboard('{Escape}');
      await userEvent.keyboard('{Escape}');

      expect(onBack).toHaveBeenCalled();
    });
  });

  describe('when the panel is on desktop resolution', () => {
    it('should open the side panel as non-modal', () => {
      const { rerender } = render(<SidePanel {...baseProps} open={false} />);
      const dialog = screen.getByRole<HTMLDialogElement>('dialog', {
        hidden: true,
      });
      vi.spyOn(dialog, 'show');
      rerender(<SidePanel {...baseProps} open />);
      expect(dialog.show).toHaveBeenCalledOnce();
    });
  });

  describe('when the panel is on mobile resolution', () => {
    it('should describe the side panel as modal', () => {
      (useMedia as Mock).mockReturnValue(true);

      const { rerender } = render(<SidePanel {...baseProps} open={false} />);
      const dialog = screen.getByRole<HTMLDialogElement>('dialog', {
        hidden: true,
      });
      vi.spyOn(dialog, 'showModal');
      rerender(<SidePanel {...baseProps} open />);
      expect(dialog.showModal).toHaveBeenCalledOnce();
    });
  });

  /**
   * FIXME: calling axe here triggers an act() warning.
   */
  it('should have no accessibility violations', async () => {
    const { container } = renderComponent();
    const actual = await axe(container);
    expect(actual).toHaveNoViolations();
  });
});
