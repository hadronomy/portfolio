import { expect, test } from 'vitest';
import { initialPrinter, printer } from '~/lib/receipt-printer';

const paper = { type: 'paper', animate: true } as const;
const print = { type: 'print', animate: true } as const;
const finish = (number: number) =>
  ({ type: 'finished', number, animate: true }) as const;

test('jobs wait for paper and print locally in sequence', () => {
  let state = printer(initialPrinter, { type: 'controller' });
  state = printer(state, paper);
  for (let i = 0; i < 3; i++) state = printer(state, print);
  expect(state).toMatchObject({
    phase: 'empty',
    pending: 3,
    tickets: initialPrinter.tickets,
  });

  state = printer(state, paper);
  for (const number of [2, 3, 4]) {
    expect(state.phase).toBe('printing');
    expect(state.tickets[0]).toEqual({ number, online: false });
    expect(state.pending).toBe(4 - number);
    state = printer(state, finish(number));
  }
  expect(state.phase).toBe('ready');
  expect(state.tickets.map((t) => t.number)).toEqual([4, 3, 2]);
  expect(printer(state, { type: 'take' }).phase).toBe('collected');
});

test('each receipt keeps the connection state at the start of its feed', () => {
  let state = printer(initialPrinter, print);
  state = printer(state, print);
  state = printer(state, { type: 'controller' });
  expect(printer(state, paper)).toBe(state);
  expect(printer(state, { type: 'take' })).toBe(state);
  state = printer(state, finish(2));
  expect(printer(state, finish(2))).toBe(state);
  expect(state.tickets).toEqual([
    { number: 3, online: false },
    { number: 2, online: true },
    ...initialPrinter.tickets,
  ]);
});

test('instant playback drains a long queue and keeps only visible tickets', () => {
  let state = printer(initialPrinter, paper);
  for (let i = 0; i < 100; i++) state = printer(state, print);
  state = printer(state, { ...paper, animate: false });
  expect(state).toMatchObject({ phase: 'ready', pending: 0 });
  expect(state.tickets.map((t) => t.number)).toEqual([101, 100, 99]);
  state = printer(state, { ...print, animate: false });
  expect(state.tickets.map((t) => t.number)).toEqual([102, 101, 100]);
});
