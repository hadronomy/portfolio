import { persistentAtom } from '@nanostores/persistent';
import type { Cue } from '~/lib/sound/cues';
import { createPlayer } from '~/lib/sound/player';

type Status = 'off' | 'on' | 'unavailable';

export const soundStatus = persistentAtom<Status>('sound', 'off', {
  encode: (status) => (status === 'on' ? 'on' : 'off'),
  decode: (stored) => (stored === 'on' ? 'on' : 'off'),
});

// The printer can be feeding a receipt while the reader operates its switches.
const printer = createPlayer();
const feedback = createPlayer();
const repeatDelay: Partial<Record<Cue, number>> = {
  tick: 72,
  success: 220,
  error: 280,
  info: 180,
  dismiss: 80,
};
let lastFeedback: { cue: Cue; at: number } | undefined;

function silence() {
  feedback.stop();
  printer.stop();
  lastFeedback = undefined;
}

if (typeof document !== 'undefined') {
  soundStatus.listen((status) => {
    if (status !== 'on') silence();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) silence();
  });
  document.addEventListener('astro:before-swap', () => printer.stop());
  window.addEventListener('pagehide', silence);
}

export function play(cue: Cue) {
  if (soundStatus.get() !== 'on' || document.hidden) return;
  // Only consecutive repeats compete. A different result must speak immediately.
  if (cue !== 'print') {
    const now = performance.now();
    if (
      lastFeedback?.cue === cue &&
      now - lastFeedback.at < (repeatDelay[cue] ?? 0)
    )
      return;
    lastFeedback = { cue, at: now };
  }
  const player = cue === 'print' ? printer : feedback;
  void player.play(cue).catch(() => soundStatus.set('unavailable'));
}

export function toggleSound() {
  if (soundStatus.get() === 'on') {
    soundStatus.set('off');
  } else {
    soundStatus.set('on');
    play('enable');
  }
}
