import {
  cleanTestStorage,
  setTestStorageKey,
  useTestStorageEngine,
} from '@nanostores/persistent';
import { ensureReady, renderToBuffer } from '@web-kits/audio';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { createPlayer } from '~/lib/sound/player';

vi.mock('@web-kits/audio', () => ({
  ensureReady: vi.fn(),
  renderToBuffer: vi.fn(async () => ({})),
}));

const start = vi.fn();
const stop = vi.fn();
const fade = vi.fn();
const context = {
  currentTime: 1,
  createBufferSource: () => ({ detune: {}, connect: vi.fn(), start, stop }),
  createGain: () => ({ gain: { setTargetAtTime: fade }, connect: vi.fn() }),
} as unknown as AudioContext;

useTestStorageEngine();

beforeEach(() => {
  vi.resetModules();
  cleanTestStorage();
  vi.clearAllMocks();
  vi.stubGlobal(
    'document',
    Object.assign(new EventTarget(), { hidden: false }),
  );
  vi.stubGlobal('window', new EventTarget());
  vi.mocked(ensureReady).mockResolvedValue(context);
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

test('the first visit and a muted visit never start audio', async () => {
  const { play, soundStatus } = await import('~/lib/sound');
  expect(soundStatus.get()).toBe('off');
  play('dark');
  expect(ensureReady).not.toHaveBeenCalled();
  expect(renderToBuffer).not.toHaveBeenCalled();
});

test('a switch can click during printing and muting fades both', async () => {
  const { play, soundStatus, toggleSound } = await import('~/lib/sound');
  soundStatus.set('on');
  play('print');
  play('open');
  await vi.waitFor(() => expect(start).toHaveBeenCalledTimes(2));
  expect(stop).not.toHaveBeenCalled();
  toggleSound();
  expect(fade).toHaveBeenCalledTimes(2);
  expect(fade).toHaveBeenCalledWith(0, 1, 0.003);
  expect(stop).toHaveBeenCalledWith(1.018);
  play('turn');
  expect(ensureReady).toHaveBeenCalledTimes(2);
});

test('scrubbing skips excess ticks and leaves the reset audible', async () => {
  const { play, soundStatus } = await import('~/lib/sound');
  const clock = vi.spyOn(performance, 'now').mockReturnValue(0);
  soundStatus.set('on');
  play('tick');
  clock.mockReturnValue(25);
  play('tick');
  expect(ensureReady).toHaveBeenCalledTimes(1);
  clock.mockReturnValue(85);
  play('tick');
  play('home');
  expect(ensureReady).toHaveBeenCalledTimes(3);
  expect(renderToBuffer).toHaveBeenCalledTimes(2);
});

test('a burst of matching results plays once, but a different result interrupts', async () => {
  const { play, soundStatus } = await import('~/lib/sound');
  const clock = vi.spyOn(performance, 'now').mockReturnValue(0);
  soundStatus.set('on');
  play('success');
  clock.mockReturnValue(120);
  play('success');
  expect(ensureReady).toHaveBeenCalledOnce();
  clock.mockReturnValue(221);
  play('success');
  play('error');
  play('error');
  play('action');
  play('dismiss');
  play('dismiss');
  expect(ensureReady).toHaveBeenCalledTimes(5);
  expect(renderToBuffer).toHaveBeenCalledTimes(4);
});

test('hiding the page cancels pending cues and suppresses background jobs', async () => {
  const { play, toggleSound } = await import('~/lib/sound');
  toggleSound();
  Object.assign(document, { hidden: true });
  document.dispatchEvent(new Event('visibilitychange'));
  play('print');
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(ensureReady).toHaveBeenCalledTimes(1);
  expect(start).not.toHaveBeenCalled();
});

test('a failed start leaves the switch ready for a retry', async () => {
  const { toggleSound, soundStatus } = await import('~/lib/sound');
  vi.mocked(ensureReady).mockRejectedValueOnce(new Error('Audio unavailable'));
  toggleSound();
  await vi.waitFor(() => expect(soundStatus.get()).toBe('unavailable'));
  toggleSound();
  await vi.waitFor(() => expect(start).toHaveBeenCalledOnce());
  expect(soundStatus.get()).toBe('on');
});

test('another tab can mute a running cue without playing an acknowledgement', async () => {
  const { toggleSound, soundStatus } = await import('~/lib/sound');
  toggleSound();
  await vi.waitFor(() => expect(start).toHaveBeenCalledOnce());
  setTestStorageKey('sound', 'off');
  expect(soundStatus.get()).toBe('off');
  expect(stop).toHaveBeenCalledOnce();
  expect(start).toHaveBeenCalledOnce();
});

test('muting while audio starts prevents a late sound', async () => {
  const ready = Promise.withResolvers<AudioContext>();
  vi.mocked(ensureReady).mockReturnValueOnce(ready.promise);
  const player = createPlayer();
  const cue = player.play('enable');
  player.stop();
  ready.resolve(context);
  await cue;
  expect(start).not.toHaveBeenCalled();
});

test('a late audio failure cannot cancel the next cue', async () => {
  const ready = Promise.withResolvers<AudioContext>();
  vi.mocked(ensureReady).mockReturnValueOnce(ready.promise);
  const player = createPlayer();
  const first = player.play('turn');
  await player.play('step');
  ready.reject(new Error('Interrupted'));
  await first;
  player.stop();
  expect(stop).toHaveBeenCalledTimes(1);
});

test('a late scrub tick cannot play after the pointer has stopped', async () => {
  const clock = vi.spyOn(performance, 'now').mockReturnValue(0);
  const cue = createPlayer().play('tick');
  clock.mockReturnValue(400);
  await cue;
  expect(start).not.toHaveBeenCalled();
});
