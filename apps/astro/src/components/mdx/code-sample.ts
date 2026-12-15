import { anchorHint } from '~/components/mdx/type-hint';

let nextHint = 0;

// Keep the native popover open until the exit finishes. Some browsers
// remove it from the top layer as soon as hidePopover runs.
async function leave(hint: HTMLElement) {
  if (!hint.matches(':popover-open')) return;
  hint.removeAttribute('data-instant');
  hint.setAttribute('data-leaving', '');
  await Promise.allSettled(
    hint.getAnimations().map((animation) => animation.finished),
  );
  if (hint.hasAttribute('data-leaving') && hint.isConnected) hint.hidePopover();
}

class CodeSample extends HTMLElement {
  #events?: AbortController;
  #timer = 0;
  #lastClose = -Infinity;

  connectedCallback() {
    this.#events = new AbortController();
    const { signal } = this.#events;
    const names = this.querySelectorAll<HTMLElement>(
      '.type-query-name, :is(.twoslash-hover, .twoslash-error-hover):has(> .twoslash-popup-container)',
    );
    if (!names.length) return;

    // One Tab stop per sample, even when every word has a type.
    let current = names[0];
    names.forEach((name, index) => {
      name.tabIndex = index === 0 ? 0 : -1;
      name.setAttribute('aria-keyshortcuts', 'ArrowLeft ArrowRight');
      name.addEventListener(
        'keydown',
        (event) => {
          if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
          event.preventDefault();
          names[index + (event.key === 'ArrowLeft' ? -1 : 1)]?.focus();
        },
        { signal },
      );
      name.addEventListener(
        'focus',
        () => {
          current.tabIndex = -1;
          current = name;
          name.tabIndex = 0;
        },
        { signal },
      );

      const pinned = name.matches('.type-query-name');
      const hint = pinned
        ? name.closest('.line')?.nextElementSibling
        : name.querySelector(':scope > .twoslash-popup-container');
      if (
        !(hint instanceof HTMLElement) ||
        (pinned && !hint.matches('.twoslash-query-line'))
      )
        return;
      hint.id = `type-hint-${++nextHint}`;
      name.setAttribute('aria-describedby', hint.id);
      if (pinned) {
        hint.addEventListener(
          'click',
          () => name.focus({ preventScroll: true }),
          { signal },
        );
      } else {
        this.#bindHint(name, hint, signal);
      }
    });
  }

  #bindHint(name: HTMLElement, hint: HTMLElement, signal: AbortSignal) {
    hint.popover = 'auto';
    hint.setAttribute('role', 'tooltip');
    let stop: (() => void) | undefined;

    const show = () => {
      clearTimeout(this.#timer);
      hint.removeAttribute('data-leaving');
      if (hint.matches(':popover-open')) return;
      hint.toggleAttribute(
        'data-instant',
        this.#recentlyOpen() || name.matches(':focus-visible'),
      );
      delete hint.dataset.side;
      hint.showPopover();
      name.setAttribute('data-inspecting', '');
      stop = anchorHint(this, name, hint);
    };

    hint.addEventListener(
      'beforetoggle',
      (event) => {
        if (event.newState !== 'closed') return;
        stop?.();
        this.#lastClose = performance.now();
        name.removeAttribute('data-inspecting');
      },
      { signal },
    );
    signal.addEventListener('abort', () => stop?.());

    name.addEventListener(
      'pointerenter',
      (event) => {
        if (event.pointerType !== 'mouse' || event.buttons) return;
        clearTimeout(this.#timer);
        if (this.#recentlyOpen()) show();
        else
          this.#timer = window.setTimeout(() => {
            if (window.getSelection()?.isCollapsed) show();
          }, 400);
      },
      { signal },
    );
    name.addEventListener(
      'pointerleave',
      (event) => {
        if (event.pointerType !== 'mouse') return;
        clearTimeout(this.#timer);
        if (name.matches(':focus-visible')) return;
        // Give a reader heading toward the margin time to cross the code.
        const grace =
          hint.dataset.side === 'right' &&
          event.clientX >= name.getBoundingClientRect().right
            ? 240
            : 90;
        this.#timer = window.setTimeout(() => leave(hint), grace);
      },
      { signal },
    );
    name.addEventListener(
      'focus',
      () => {
        if (name.matches(':focus-visible')) show();
      },
      { signal },
    );
    name.addEventListener('blur', () => hint.hidePopover(), { signal });
    name.addEventListener(
      'click',
      (event) => {
        if (
          !hint.contains(event.target as Node) &&
          !window.getSelection()?.toString()
        )
          show();
      },
      { signal },
    );
  }

  #recentlyOpen() {
    return (
      performance.now() - this.#lastClose < 350 ||
      !!this.querySelector(':popover-open')
    );
  }

  disconnectedCallback() {
    clearTimeout(this.#timer);
    this.#events?.abort();
  }
}

customElements.define('code-sample', CodeSample);
