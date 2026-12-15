import { installLinkHints } from '~/components/mdx/link-hint';

class ArticleProse extends HTMLElement {
  #events?: AbortController;

  connectedCallback() {
    this.#events = new AbortController();
    const { signal } = this.#events;
    installLinkHints(this, signal);
    for (const frame of this.querySelectorAll<HTMLElement>(
      '.table-scroll, .katex-display',
    )) {
      const edges = () => {
        const remaining = frame.scrollWidth - frame.clientWidth;
        const x = Math.abs(frame.scrollLeft);
        frame.toggleAttribute('data-before', x > 1);
        frame.toggleAttribute('data-after', remaining - x > 1);
      };

      // Either side can resize. A web font can change the equation's width
      // while the reading column stays put.
      const observer = new ResizeObserver(() => {
        if (frame.scrollWidth > frame.clientWidth + 1) frame.tabIndex = 0;
        else frame.removeAttribute('tabindex');
        edges();
      });
      observer.observe(frame);
      if (frame.firstElementChild) observer.observe(frame.firstElementChild);
      frame.addEventListener('scroll', edges, { signal, passive: true });
      signal.addEventListener('abort', () => observer.disconnect());
    }
  }

  disconnectedCallback() {
    this.#events?.abort();
  }
}

customElements.define('article-prose', ArticleProse);
