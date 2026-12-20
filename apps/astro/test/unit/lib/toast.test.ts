import { afterEach, beforeEach, expect, expectTypeOf, test, vi } from 'vitest';
import { createToastQueue, type Toast, type ToastOptions } from '~/lib/toast';

function setup() {
  const queue = createToastQueue();
  const shown: (Toast | undefined)[] = [];
  const unsubscribe = queue.subscribe(([item]) => {
    if (!shown.length || shown.at(-1) !== item) shown.push(item);
  });
  return { ...queue, unsubscribe, current: () => shown.at(-1), shown };
}

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

test('a new message interrupts the front and returns its unused time on expiry', () => {
  const { show, current, shown } = setup();
  show('First');
  vi.advanceTimersByTime(1800);
  show('Second', { duration: 300 });
  expect(vi.getTimerCount()).toBe(1);
  vi.advanceTimersByTime(299);
  expect(current()?.message).toBe('Second');
  vi.advanceTimersByTime(400);
  expect(current()?.message).toBe('First');
  vi.advanceTimersByTime(1);
  expect(shown.map((item) => item?.message)).toEqual([
    undefined,
    'First',
    'Second',
    'First',
    undefined,
  ]);
  expect(vi.getTimerCount()).toBe(0);
});

test('updates refresh the active timer and invalidate stale dismissals', () => {
  const { show, current } = setup();
  const dismiss = show('Saving', { id: 'save' });
  vi.advanceTimersByTime(2000);
  show('Saved', { id: 'save', tone: 'success' });
  dismiss();
  vi.advanceTimersByTime(2199);
  expect(current()?.message).toBe('Saved');
  vi.advanceTimersByTime(1);
  expect(current()).toBeUndefined();
});

test('updating a covered message promotes it without duplicating it', () => {
  const { show, current } = setup();
  const stale = show('Queued', { id: 'job' });
  show('Other');
  show('Ready', { id: 'job' });
  stale();
  expect(current()?.message).toBe('Ready');
  current()?.dismiss();
  expect(current()?.message).toBe('Other');
  current()?.dismiss();
  expect(current()).toBeUndefined();
});

test('a burst keeps the newest messages and restores the recovery field', () => {
  const { show, current, subscribe } = setup();
  const field = { value: 'R6A', label: 'Reference' };
  const dismiss = show('Read this', { field });
  field.value = 'Changed';
  for (let i = 0; i < 10; i++) show(String(i));
  const order: string[][] = [];
  subscribe((items) => order.push(items.map((item) => item.message)));
  expect(order[0]).toEqual(['9', '8', '7', 'Read this']);
  vi.runAllTimers();
  expect(current()?.field?.value).toBe('R6A');
  expect(current()?.duration).toBe('until-dismissed');
  dismiss();
  expect(current()).toBeUndefined();
});

test('the stack stays bounded even if all messages require dismissal', () => {
  const { show, current } = setup();
  for (let i = 0; i < 5; i++) show(String(i), { duration: 'until-dismissed' });
  for (const message of ['4', '3', '2', '1']) {
    expect(current()?.message).toBe(message);
    current()?.dismiss();
  }
  expect(current()).toBeUndefined();
  expect(vi.getTimerCount()).toBe(0);
});

test('only visible time counts, including when a message arrives while paused', () => {
  const { show, setPaused, current } = setup();
  setPaused(true);
  show('Saved', { duration: 1000 });
  vi.advanceTimersByTime(5000);
  setPaused(false);
  vi.advanceTimersByTime(600);
  setPaused(true);
  vi.advanceTimersByTime(5000);
  setPaused(true);
  setPaused(false);
  vi.advanceTimersByTime(399);
  expect(current()?.message).toBe('Saved');
  vi.advanceTimersByTime(1);
  expect(current()).toBeUndefined();
});

test('teardown releases listeners, clears the timer and discards pending messages', () => {
  const { show, clear, subscribe, unsubscribe, shown } = setup();
  const dismiss = show('One', { id: 'test' });
  show('Two');
  unsubscribe();
  clear();
  expect(vi.getTimerCount()).toBe(0);
  expect(shown.map((item) => item?.message)).toEqual([undefined, 'One', 'Two']);
  const listener = vi.fn();
  subscribe(listener);
  expect(listener).toHaveBeenCalledWith([]);
  show('New', { id: 'test' });
  dismiss();
  expect(listener).toHaveBeenCalledTimes(2);
});

test('invalid durations cannot replace a visible message', () => {
  const { show, current } = setup();
  show('Keep', { id: 'edit' });
  for (const duration of [0, 0.1, -1, NaN, Infinity, 2 ** 31]) {
    expect(() => show('Bad', { id: 'edit', duration })).toThrow(RangeError);
  }
  expect(current()?.message).toBe('Keep');
});

test('a persistent message can replace a timer and become timed again', () => {
  const { show, current } = setup();
  const id = 'export';
  show('Preparing', { id });
  const dismiss = show('Waiting for confirmation', {
    id,
    duration: 'until-dismissed',
  });
  expect(vi.getTimerCount()).toBe(0);
  expect(current()?.duration).toBe('until-dismissed');
  show('Ready', { id, duration: 500 });
  dismiss();
  expect(current()?.duration).toBe(500);
  vi.advanceTimersByTime(500);
  expect(current()).toBeUndefined();
});

test('selectable values exclude timeouts and extra detail', () => {
  type WithField = Extract<ToastOptions, { field: unknown }>;
  expectTypeOf<WithField['duration']>().toEqualTypeOf<undefined>();
  expectTypeOf<WithField['detail']>().toEqualTypeOf<undefined>();
  expectTypeOf<ToastOptions['duration']>().toEqualTypeOf<
    number | 'until-dismissed' | undefined
  >();
});

test('actions wait for activation and run once even when they reuse the ID', () => {
  const { show, current } = setup();
  const run = vi.fn(() => show('Restored', { id: 'edit' }));
  show('Removed', { id: 'edit', action: { label: 'Undo', run } });
  const action = current()?.action;
  expect(action?.label).toBe('Undo');
  expect(vi.getTimerCount()).toBe(0);
  action?.run();
  action?.run();
  expect(run).toHaveBeenCalledTimes(1);
  expect(current()?.message).toBe('Restored');
  expect(vi.getTimerCount()).toBe(1);
});

test('dismissed and superseded actions cannot affect the current toast', () => {
  const { show, current } = setup();
  const run = vi.fn();
  const options = { id: 'sample', action: { label: 'Select code', run } };
  show('Copy failed', options);
  const first = current()?.action;
  const cancel = show('Copy failed', options);
  const second = current()?.action;
  first?.run();
  expect(current()?.action).toBe(second);
  cancel();
  second?.run();
  expect(run).not.toHaveBeenCalled();
  expect(current()).toBeUndefined();
});

test('actions require a label and exclude timeouts and fields', () => {
  type WithAction = Extract<ToastOptions, { action: unknown }>;
  expectTypeOf<WithAction['duration']>().toEqualTypeOf<undefined>();
  expectTypeOf<WithAction['field']>().toEqualTypeOf<undefined>();
  const { show, current } = setup();
  show('Keep');
  expect(() =>
    show('Invalid', { action: { label: '  ', run: vi.fn() } }),
  ).toThrow(TypeError);
  expect(current()?.message).toBe('Keep');
});

test('removing a covered item preserves both the front and paused clocks', () => {
  const { show, current, setPaused } = setup();
  show('First', { duration: 800 });
  vi.advanceTimersByTime(600);
  setPaused(true);
  const cancel = show('Second');
  show('Third', { duration: 500 });
  vi.advanceTimersByTime(5000);
  setPaused(false);
  vi.advanceTimersByTime(300);
  cancel();
  vi.advanceTimersByTime(200);
  expect(current()?.message).toBe('First');
  vi.advanceTimersByTime(199);
  expect(current()?.message).toBe('First');
  vi.advanceTimersByTime(1);
  expect(current()).toBeUndefined();
});
