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
let lastTick = -Infinity;

function silence() {
  feedback.stop();
  printer.stop();
  lastTick = -Infinity;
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
  // Drop intermediate ruler marks instead of queuing audio behind the pointer.
  if (cue === 'tick') {
    const now = performance.now();
    if (now - lastTick < 72) return;
    lastTick = now;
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
