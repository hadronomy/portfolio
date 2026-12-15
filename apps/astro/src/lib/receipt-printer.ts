export type Ticket = { number: number; online: boolean };

type Printer = {
  online: boolean;
  tickets: readonly [Ticket, ...Ticket[]];
} & (
  | { phase: 'empty' | 'printing'; pending: number }
  | { phase: 'ready' | 'collected'; pending: 0 }
);

type Action =
  | { type: 'controller' | 'take' }
  | { type: 'paper' | 'print'; animate: boolean }
  | { type: 'finished'; number: number; animate: boolean };

export const initialPrinter: Printer = {
  online: true,
  phase: 'ready',
  pending: 0,
  tickets: [{ number: 1, online: true }],
};

// Instant playback drains the entire queue. Only the last three slips fit on the desk.
function feed(state: Printer, count: number, animate: boolean): Printer {
  const number = state.tickets[0].number + (animate ? 1 : count);
  const ticket = (offset: number) => ({
    number: number - offset,
    online: state.online,
  });
  const previous = animate
    ? state.tickets
    : [
        ...Array.from({ length: Math.min(count - 1, 2) }, (_, i) =>
          ticket(i + 1),
        ),
        ...state.tickets,
      ];
  return {
    online: state.online,
    tickets: [ticket(0), ...previous.slice(0, 2)],
    ...(animate
      ? { phase: 'printing', pending: count - 1 }
      : { phase: 'ready', pending: 0 }),
  };
}

export function printer(state: Printer, action: Action): Printer {
  switch (action.type) {
    case 'controller':
      return { ...state, online: !state.online };
    case 'take':
      return state.phase === 'ready' ? { ...state, phase: 'collected' } : state;
    case 'paper':
      if (state.phase === 'printing') return state;
      if (state.phase !== 'empty') return { ...state, phase: 'empty' };
      return state.pending
        ? feed(state, state.pending, action.animate)
        : { ...state, phase: 'collected', pending: 0 };
    case 'print':
      if (state.phase === 'empty' || state.phase === 'printing')
        return { ...state, pending: state.pending + 1 };
      return feed(state, 1, action.animate);
    case 'finished':
      if (
        state.phase !== 'printing' ||
        action.number !== state.tickets[0].number
      )
        return state;
      return state.pending
        ? feed(state, state.pending, action.animate)
        : { ...state, phase: 'ready', pending: 0 };
  }
}
