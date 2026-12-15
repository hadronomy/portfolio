/**
 * Whether a finger is scrolling the page right now.
 *
 * A phone GPU has no room for extra work while it composites a fling: every
 * frame spent on it is a frame the page's own tiles wait for, and the fling
 * runs into blank screen. Features that cost the GPU on every frame listen
 * here and step aside until the page comes to rest. A mouse or trackpad never
 * reports a scroll here, because a desktop GPU has the room.
 */

/** Without `scrollend`, how long a touch scroll has to be quiet to count as over. */
const SETTLE_MS = 150;

/*
  `scrollend` says exactly when a fling has come to rest. A busy main thread
  can leave longer gaps between scroll events than any settle time, which
  would end the scroll mid-fling. The timer is the answer where `scrollend` is
  missing, and a backstop where it is not.
*/
const BACKSTOP_MS = 1000;

const listeners = new Set<(scrolling: boolean) => void>();
let scrolling = false;
let settle = 0;
let watching = false;

const set = (next: boolean) => {
  if (next === scrolling) return;
  scrolling = next;
  for (const listener of listeners) listener(scrolling);
};

function watch() {
  watching = true;
  const touch = window.matchMedia('(pointer: coarse)');
  const ends = 'onscrollend' in window;
  let position = window.scrollY;
  const rest = () => {
    window.clearTimeout(settle);
    set(false);
  };
  // History restoration queues a scroll event even though the destination
  // is already at rest. Only movement from that position starts a fling.
  document.addEventListener('astro:after-swap', () => {
    position = window.scrollY;
    rest();
  });
  addEventListener(
    'scroll',
    () => {
      if (!touch.matches || position === window.scrollY) return;
      position = window.scrollY;
      window.clearTimeout(settle);
      settle = window.setTimeout(rest, ends ? BACKSTOP_MS : SETTLE_MS);
      set(true);
    },
    { passive: true },
  );
  if (ends) addEventListener('scrollend', rest, { passive: true });
}

/**
 * Calls `listener` each time a touch scroll starts (`true`) or comes to rest
 * (`false`). Returns a function that stops the calls.
 */
export function onTouchScroll(listener: (scrolling: boolean) => void) {
  if (!watching) watch();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
