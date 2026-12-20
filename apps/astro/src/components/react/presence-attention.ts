export type Attention = 'watch' | 'curious' | 'shy' | 'drowsy' | 'sleep';

type Point = { x: number; y: number };

// Time since the pointer settled, in milliseconds. Close eye contact gets
// a single bashful glance. Someone reading beside the portrait gets quiet.
const CLOSE = 23;
const PAUSE = 620;
const GLANCE = 1450;
const RETURN = 2050;
const DROWSY = 11500;
const SLEEP = 20000;

export function createAttention(change: (pose: Attention) => void) {
  let anchor: Point | undefined;
  let timer: ReturnType<typeof setTimeout>;
  let since = 0;
  let current: Attention = 'watch';

  function stop() {
    clearTimeout(timer);
    anchor = undefined;
    current = 'watch';
  }

  function tick() {
    if (!anchor) return;
    const elapsed = performance.now() - since;
    const d = Math.hypot(anchor.x, anchor.y);
    const close = d <= CLOSE;
    let next: Attention = 'watch';
    let deadline = DROWSY;
    if (elapsed >= SLEEP) {
      stop();
      change('sleep');
      return;
    }
    if (elapsed >= DROWSY) {
      next = 'drowsy';
      deadline = SLEEP;
    } else if (elapsed < PAUSE) {
      deadline = PAUSE;
    } else if (d < 110 && elapsed < GLANCE) {
      next = 'curious';
      deadline = GLANCE;
    } else if (close && elapsed < RETURN) {
      next = 'shy';
      deadline = RETURN;
    }
    timer = setTimeout(tick, Math.ceil(deadline - elapsed));
    if (current === next) return;
    current = next;
    change(next);
  }

  function follow(x: number, y: number) {
    // Ignore sensor jitter, but count a slow drift away from the original point.
    if (anchor && Math.hypot(x - anchor.x, y - anchor.y) < 4) return;
    const now = performance.now();
    // During continuous movement the pending pause can check the latest
    // timestamp. Once settled, bring the next check forward from drowsiness.
    const settled = !anchor || now - since >= PAUSE;
    anchor = { x, y };
    since = now;
    if (settled) {
      clearTimeout(timer);
      tick();
    }
  }

  return { follow, stop };
}
