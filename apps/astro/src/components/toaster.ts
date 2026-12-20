import { play } from '~/lib/sound';
import { type Toast, toasts } from '~/lib/toast';

function find<T extends HTMLElement = HTMLElement>(
  root: ParentNode,
  selector: string,
) {
  const part = root.querySelector<T>(selector);
  if (!part) throw new Error(`Missing ${selector} in Toaster`);
  return part;
}

function populate(card: HTMLElement, item: Toast) {
  const persistent = item.duration === 'until-dismissed';
  card.dataset.tone = item.tone;
  card.toggleAttribute('data-persistent', persistent);
  card.toggleAttribute(
    'data-letter',
    !!item.field || (!!item.detail && (persistent || item.tone === 'error')),
  );
  const icons = Array.from(
    card.querySelectorAll<HTMLElement>('[data-toast-icon]'),
  );
  const name = icons.some((icon) => icon.dataset.toastIcon === item.icon)
    ? item.icon
    : item.tone;
  for (const icon of icons) icon.hidden = icon.dataset.toastIcon !== name;
  find(card, '.message').textContent = item.message;
  const detail = find(card, '.detail');
  detail.textContent = item.detail ?? '';
  detail.hidden = !item.detail;
  find(card, '.dismiss').hidden = !persistent;
  const action = find(card, '.action');
  action.hidden = !item.action;
  find(action, 'span').textContent = item.action?.label ?? '';
  const field = find<HTMLInputElement>(card, 'input');
  field.hidden = !item.field;
  field.value = item.field?.value ?? '';
  field.setAttribute('aria-label', item.field?.label ?? '');
}

function sameNotice(a: Toast, b: Toast) {
  return (
    a.message === b.message &&
    a.tone === b.tone &&
    a.icon === b.icon &&
    a.detail === b.detail &&
    a.action?.label === b.action?.label &&
    a.field?.value === b.field?.value &&
    a.field?.label === b.field?.label &&
    (a.duration === 'until-dismissed') === (b.duration === 'until-dismissed')
  );
}

class Toaster extends HTMLElement {
  private events?: AbortController;
  private items: readonly Toast[] = [];
  private readonly cards = new Map<Toast['id'], HTMLElement>();
  private readonly template = find<HTMLTemplateElement>(this, 'template');
  private readonly toggle = find<HTMLButtonElement>(this, '.expand');
  private readonly status = find(this, '[role="status"]');
  private readonly observer = new ResizeObserver(() => this.layout());
  private previousFocus?: HTMLElement;
  private expanded = false;

  connectedCallback() {
    this.events = new AbortController();
    const { signal } = this.events;
    const visibility = () => toasts.setPaused(document.hidden || this.expanded);
    visibility();
    document.addEventListener('visibilitychange', visibility, { signal });
    signal.addEventListener(
      'abort',
      toasts.subscribe((items) => this.render(items)),
    );

    this.addEventListener(
      'pointerenter',
      (event) => {
        if (event.pointerType === 'mouse' && this.items.length > 1) {
          delete this.dataset.instant;
          this.expand(true);
        }
      },
      { signal },
    );
    this.addEventListener(
      'pointerleave',
      (event) => {
        if (event.pointerType === 'mouse' && !this.matches(':focus-within'))
          this.expand(false);
      },
      { signal },
    );
    this.toggle.addEventListener(
      'click',
      (event) => {
        this.toggleAttribute('data-instant', event.detail === 0);
        this.expand(!this.expanded);
      },
      { signal },
    );
    document.addEventListener(
      'pointerdown',
      (event) => {
        if (event.target instanceof Node && !this.contains(event.target))
          this.expand(false);
      },
      { signal },
    );

    document.addEventListener(
      'keydown',
      (event) => {
        if (
          event.key !== 'Escape' ||
          event.defaultPrevented ||
          !this.items.length
        )
          return;
        this.dataset.instant = '';
        if (this.expanded) {
          this.toggle.focus({ preventScroll: true });
          this.expand(false);
        } else this.dismiss(this.items[0]);
      },
      { signal },
    );
    this.addEventListener(
      'focusin',
      (event) => {
        const from = event.relatedTarget;
        if (from instanceof HTMLElement && !this.contains(from))
          this.previousFocus = from;
      },
      { signal },
    );
    this.addEventListener(
      'focusout',
      (event) => {
        if (
          (event.relatedTarget instanceof Node &&
            this.contains(event.relatedTarget)) ||
          (this.matches(':hover') && matchMedia('(hover: hover)').matches)
        )
          return;
        this.expand(false);
      },
      { signal },
    );

    // WebKit can place the caret after the click handler returns.
    const select = (event: Event) => {
      const field = event.target;
      if (field instanceof HTMLInputElement)
        requestAnimationFrame(() => {
          if (document.activeElement === field) field.select();
        });
    };
    this.addEventListener('focusin', select, { signal });
    this.addEventListener('click', select, { signal });
  }

  disconnectedCallback() {
    this.events?.abort();
    this.observer.disconnect();
    this.expanded = false;
    this.items = [];
    this.cards.clear();
    for (const card of this.querySelectorAll('.card')) card.remove();
    toasts.clear();
  }

  private expand(open: boolean) {
    if (open === this.expanded || this.items.length < 2) return;
    this.expanded = open;
    toasts.setPaused(document.hidden || open);
    this.layout();
  }

  private dismiss(item: Toast) {
    play('dismiss');
    item.dismiss();
  }

  private layout() {
    const cards = Array.from(
      this.querySelectorAll<HTMLElement>('.card:not([data-exiting])'),
    );
    if (!cards.length) return;
    // Measure natural sizes together. Only the paper scales. Text always draws at 1:1.
    const sizes = cards.map((card) => ({
      width: card.offsetWidth,
      height: card.offsetHeight,
    }));
    const front = sizes[0];
    if (!front.width || !front.height) return;
    let offset = 0;
    const width = this.expanded
      ? Math.max(...sizes.map((size) => size.width))
      : front.width;
    for (const [index, card] of cards.entries()) {
      const behind = !this.expanded && index > 0;
      const { width: w, height: h } = sizes[index];
      const lift = behind ? index * 8 : offset;
      card.style.zIndex = String(cards.length - index);
      card.style.setProperty('--lift', `-${lift}px`);
      card.style.setProperty(
        '--spread',
        `${this.expanded ? (width - w) / 2 : 0}px`,
      );
      card.style.setProperty(
        '--paper-x',
        String((width - (behind ? index * 14 : 0)) / w),
      );
      card.style.setProperty(
        '--paper-y',
        String(behind ? front.height / h : 1),
      );
      card.toggleAttribute('data-behind', behind);
      card.inert = behind;
      offset += h + 9;
    }
    this.toggle.style.width = `${width}px`;
    this.toggle.style.height = `${this.expanded ? offset - 9 : front.height + (cards.length - 1) * 8}px`;
    this.toggle.setAttribute('aria-expanded', String(this.expanded));
    this.toggle.setAttribute(
      'aria-label',
      `${this.expanded ? 'Collapse' : 'Expand'} ${cards.length} notifications`,
    );
  }

  private render(items: readonly Toast[]) {
    const previous = this.items;
    this.items = items;
    const front = items[0];
    const arrival = front && !previous.includes(front);
    this.toggleAttribute('data-visible', !!front);
    if (arrival) {
      play(front.tone);
      this.toggleAttribute('data-instant', front.instant);
      this.querySelector('[data-exiting="replace"]')?.remove();
    }
    if (front !== previous[0]) {
      this.status.textContent = front
        ? [
            front.message,
            front.detail,
            front.field?.value,
            front.field?.label,
            front.action?.label,
          ]
            .filter(Boolean)
            .join('. ')
        : '';
    }

    for (const item of previous) {
      if (items.includes(item)) continue;
      const card = this.cards.get(item.id);
      if (!card) continue;
      const replacing = item.id === front?.id;
      // A timer reset keeps the field selection and any motion in progress.
      if (replacing && item === previous[0] && sameNotice(item, front))
        continue;
      const expanded = this.expanded;
      this.restoreFocus(card);
      this.observer.unobserve(card);
      this.cards.delete(item.id);
      card.inert = true;
      // An evicted card is already covered. Do not retain it during bursts.
      if (card.hasAttribute('data-behind') && items.length >= previous.length) {
        card.remove();
        continue;
      }
      if (replacing) card.dataset.exiting = 'replace';
      else if (expanded) {
        // The row that closes the gap must pass over the fading text.
        card.style.zIndex = '0';
        card.dataset.exiting = 'row';
      } else if (item === previous[0] && front && !arrival) {
        card.dataset.exiting = 'uncover';
      } else card.dataset.exiting = 'dismiss';
      const motion = card.getAnimations();
      if (motion.length)
        void Promise.allSettled(
          motion.map((animation) => animation.finished),
        ).then(() => card.remove());
      else card.remove();
    }
    if (items.length < 2) {
      this.restoreFocus(this.toggle);
      this.expanded = false;
      toasts.setPaused(document.hidden);
    }
    this.toggle.hidden = items.length < 2;
    for (const item of items) {
      if (this.cards.has(item.id)) continue;
      const card = find(
        document.importNode(this.template.content, true),
        '.card',
      );
      card.toggleAttribute('data-stacked', previous.length > 0);
      populate(card, item);
      card.onclick = (event) => {
        const button =
          event.target instanceof Element && event.target.closest('button');
        if (!button || card.inert) return;
        const current = this.items.find((entry) => entry.id === item.id);
        if (!current) return;
        this.toggleAttribute('data-instant', event.detail === 0);
        if (button.matches('.action') && current.action) {
          play('action');
          current.action.run();
        } else if (button.matches('.dismiss')) this.dismiss(current);
      };
      this.cards.set(item.id, card);
      this.observer.observe(card);
      // DOM order also determines keyboard traversal through the expanded stack.
      if (item === front) this.template.after(card);
      else this.append(card);
    }
    // A new arrival must not make a focused recovery field inert.
    if (items.length > 1 && this.querySelector('.card:focus-within')) {
      this.expanded = true;
      toasts.setPaused(true);
    }
    this.layout();
  }

  private restoreFocus(node: HTMLElement) {
    if (!node.contains(document.activeElement)) return;
    this.previousFocus?.focus({ preventScroll: true });
    this.previousFocus = undefined;
  }
}

if (!customElements.get('site-toaster'))
  customElements.define('site-toaster', Toaster);
