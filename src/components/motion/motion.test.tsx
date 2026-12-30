import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Expand } from './Expand';
import { SwipeRow } from './SwipeRow';

describe('Expand', () => {
  it('mounts its content only while open, and drops it after closing', () => {
    vi.useFakeTimers();
    const { rerender, container } = render(<Expand open={false}>Details</Expand>);
    expect(screen.queryByText('Details')).not.toBeInTheDocument();

    rerender(<Expand open>Details</Expand>);
    expect(screen.getByText('Details')).toBeInTheDocument();
    expect(container.firstElementChild).toHaveAttribute('data-open');

    rerender(<Expand open={false}>Details</Expand>);
    expect(container.firstElementChild).not.toHaveAttribute('data-open');
    act(() => { vi.advanceTimersByTime(400); });
    expect(screen.queryByText('Details')).not.toBeInTheDocument();
    vi.useRealTimers();
  });
});

describe('SwipeRow', () => {
  // jsdom has no PointerEvent, so coordinates ride on a MouseEvent with the pointer's name.
  const pointer = (el: Element, type: string, clientX: number, clientY: number) => {
    const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX, clientY });
    Object.defineProperty(event, 'pointerType', { value: 'touch' });
    fireEvent(el, event);
  };
  const swipe = (el: Element, dx: number) => {
    pointer(el, 'pointerdown', 200, 10);
    pointer(el, 'pointermove', 200 + dx / 2, 10);
    pointer(el, 'pointermove', 200 + dx, 10);
    pointer(el, 'pointerup', 200 + dx, 10);
  };

  it('keeps the action out of reach until the row is swiped open, then runs it', () => {
    const onAction = vi.fn();
    render(<SwipeRow actionLabel="Remove" onAction={onAction}>Ann pays Bob</SwipeRow>);
    const action = screen.getByText('Remove').closest('button')!;
    expect(action).toHaveAttribute('tabindex', '-1');

    swipe(screen.getByText('Ann pays Bob'), -120);
    expect(action).toHaveAttribute('tabindex', '0');

    fireEvent.click(action);
    expect(onAction).toHaveBeenCalledTimes(1);
    expect(action).toHaveAttribute('tabindex', '-1');
  });

  it('ignores a vertical drag and a short nudge', () => {
    render(<SwipeRow actionLabel="Remove" onAction={() => {}}>Row</SwipeRow>);
    const row = screen.getByText('Row');
    const action = screen.getByText('Remove').closest('button')!;
    pointer(row, 'pointerdown', 200, 10);
    pointer(row, 'pointermove', 195, 60);
    pointer(row, 'pointermove', 80, 120);
    pointer(row, 'pointerup', 80, 120);
    expect(action).toHaveAttribute('tabindex', '-1');

    swipe(row, -20);
    expect(action).toHaveAttribute('tabindex', '-1');
  });
});
