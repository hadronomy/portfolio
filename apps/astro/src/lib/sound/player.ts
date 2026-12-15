import { ensureReady, renderToBuffer } from '@web-kits/audio';
import { type Cue, cues } from '~/lib/sound/cues';

const buffers = new Map<Cue, Promise<AudioBuffer>>();

function bufferFor(cue: Cue) {
  const cached = buffers.get(cue);
  if (cached) return cached;
  const layers = cues[cue];
  const end = Math.max(
    ...layers.map(
      ({ delay = 0, envelope }) =>
        delay + (envelope?.attack ?? 0) + (envelope?.decay ?? 0),
    ),
  );
  // Leave the exponential decay a short tail before the buffer ends.
  const buffer = renderToBuffer({ layers }, { duration: end + 0.1 });
  buffers.set(cue, buffer);
  void buffer.catch(() => buffers.delete(cue));
  return buffer;
}

// Fade the complete sound. Cancelling individual gain envelopes can start
// a delayed layer at full volume just before its source stops.
function start(context: AudioContext, buffer: AudioBuffer) {
  const source = context.createBufferSource();
  const level = context.createGain();
  source.buffer = buffer;
  source.detune.value = (Math.random() - 0.5) * 18;
  level.gain.value = 0.96 + Math.random() * 0.08;
  source.connect(level);
  level.connect(context.destination);
  source.start();

  return () => {
    const now = context.currentTime;
    level.gain.setTargetAtTime(0, now, 0.003);
    source.stop(now + 0.018);
  };
}

export function createPlayer() {
  let release: (() => void) | undefined;
  let revision = 0;

  function stop() {
    revision++;
    release?.();
    release = undefined;
  }

  async function play(cue: Cue) {
    const current = ++revision;
    const requested = performance.now();
    try {
      const [context, buffer] = await Promise.all([
        ensureReady({ latencyHint: 'interactive' }),
        bufferFor(cue),
      ]);
      if (current !== revision) return;
      // A suspended tab can resume long after the gesture that woke it.
      if (cue !== 'enable' && performance.now() - requested > 200) return;
      release?.();
      release = start(context, buffer);
    } catch (error) {
      if (current === revision) throw error;
    }
  }

  return { play, stop };
}
