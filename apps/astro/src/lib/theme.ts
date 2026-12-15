import { persistentAtom } from '@nanostores/persistent';

export type Theme = 'light' | 'dark';

/** A missing preference follows the device, including changes while the page is open. */
const preference = persistentAtom<Theme | undefined>('theme', undefined, {
  encode: (value) => value,
  decode: (value) =>
    value === 'dark' || value === 'light' ? value : undefined,
});

const system = window.matchMedia('(prefers-color-scheme: dark)');

export const resolvedTheme = (): Theme =>
  preference.get() ?? (system.matches ? 'dark' : 'light');

function apply(page: Document) {
  page.documentElement.classList.toggle('dark', resolvedTheme() === 'dark');
}

export function initTheme() {
  preference.subscribe(() => apply(document));
  system.addEventListener('change', () => {
    if (!preference.get()) apply(document);
  });
  // Astro copies the incoming root attributes during the swap.
  document.addEventListener('astro:before-swap', ({ newDocument }) =>
    apply(newDocument),
  );
}

export function toggleTheme({ animate = false } = {}) {
  const root = document.documentElement;
  root.dataset.themeChange = animate ? 'animate' : 'instant';
  preference.set(resolvedTheme() === 'dark' ? 'light' : 'dark');

  // A second tap can reverse the transition. Only the last one clears the marker.
  const canvas = () =>
    root
      .getAnimations()
      .find(
        (animation) =>
          animation instanceof CSSTransition &&
          animation.transitionProperty === 'background-color',
      );
  const settle = () => {
    if (!canvas()) delete root.dataset.themeChange;
  };
  const change = canvas();
  if (change) change.finished.then(settle, settle);
  else delete root.dataset.themeChange;
}
