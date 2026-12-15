import {
  autoUpdate,
  computePosition,
  flip,
  inline,
  offset,
  shift,
} from '@floating-ui/dom';

export function installLinkHints(article: HTMLElement, signal: AbortSignal) {
  const hint = article.parentElement?.querySelector<HTMLElement>('.link-hint');
  const label = hint?.querySelector('span');
  if (!hint || !label) return;

  let current: HTMLAnchorElement | undefined;
  let timer: number | undefined;
  let stop: (() => void) | undefined;
  let lastClose = -Infinity;

  const close = () => {
    current = undefined;
    window.clearTimeout(timer);
    if (!stop) return;
    stop();
    stop = undefined;
    lastClose = performance.now();
    hint.hidePopover();
  };

  const show = (link: HTMLAnchorElement) => {
    label.textContent = link.dataset.destination ?? '';
    hint.toggleAttribute('data-external', !!link.dataset.cursor);
    hint.showPopover();
    stop = autoUpdate(link, hint, async () => {
      const { x, y, placement } = await computePosition(link, hint, {
        strategy: 'fixed',
        placement: 'top',
        middleware: [
          inline(),
          offset(9),
          flip({ padding: 8 }),
          shift({ padding: 8 }),
        ],
      });
      if (current !== link) return;
      hint.style.left = `${x}px`;
      hint.style.top = `${y}px`;
      hint.dataset.placement = placement;
    });
  };

  for (const link of article.querySelectorAll<HTMLAnchorElement>(
    'a[data-destination]:not([title], :has(img, picture))',
  )) {
    const dismiss = () => {
      if (current === link) close();
    };
    link.addEventListener(
      'pointerenter',
      (event) => {
        if (event.pointerType !== 'mouse') return;
        close();
        if (
          link.dataset.cursor &&
          document.documentElement.classList.contains('cursor-hidden')
        )
          return;
        current = link;
        const delay = performance.now() - lastClose < 250 ? 0 : 460;
        timer = window.setTimeout(() => show(link), delay);
      },
      { signal },
    );
    link.addEventListener(
      'focus',
      () => {
        if (!link.matches(':focus-visible')) return;
        close();
        current = link;
        show(link);
      },
      { signal },
    );
    link.addEventListener('pointerleave', dismiss, { signal });
    link.addEventListener('blur', dismiss, { signal });
    link.addEventListener('click', dismiss, { signal });
  }
  document.addEventListener(
    'keydown',
    (event) => {
      if (event.key === 'Escape') close();
    },
    { signal },
  );
  signal.addEventListener('abort', close);
}
