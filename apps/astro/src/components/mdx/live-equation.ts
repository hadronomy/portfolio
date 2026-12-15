import {
  displayResult,
  inputFormat,
  loadEquation,
  snapValue,
} from '~/components/mdx/equation';
import { play } from '~/lib/sound';

// KaTeX exposes the formula through MathML. Keep the visual copy out of
// the accessibility tree except for the editable numbers.
function exposeEditors(root: Element) {
  root.removeAttribute('aria-hidden');
  for (const child of root.children) {
    if (child.matches('input')) continue;
    if (child.querySelector('input')) exposeEditors(child);
    else child.setAttribute('aria-hidden', 'true');
  }
}

class LiveEquation extends HTMLElement {
  #events?: AbortController;

  async connectedCallback() {
    this.#events = new AbortController();
    const { signal } = this.#events;
    const model = await loadEquation(this.dataset.name ?? '');
    if (signal.aborted) return;

    const formula = this.querySelector('.katex-html');
    const reset = this.querySelector('button');
    const result = this.querySelector('.answer b');
    if (!formula || !reset || !result)
      throw new Error('Missing equation controls.');
    const entries = Object.entries(model.inputs);
    const values = Object.fromEntries(
      entries.map(([key, spec]) => [key, spec.initial]),
    );
    let dragging = false;

    const terms = [
      ...formula.querySelectorAll<HTMLElement>(
        '[data-term]:not([data-term=result])',
      ),
    ].map((mark) => {
      const key = mark.dataset.term ?? '';
      const caption = this.querySelector<HTMLElement>(`[data-key="${key}"]`);
      const number = caption?.querySelector('b');
      if (!caption || !number) throw new Error(`Missing caption for "${key}".`);
      const value = document.createElement('span');
      value.className = 'term-value';
      mark.append(value);
      mark.style.setProperty('--ink', `var(--term-${key})`);
      const spec = model.inputs[key];
      const { format, sample } = inputFormat(spec);
      value.dataset.sample = sample;
      return { key, mark, number, value, caption, spec, format };
    });

    const update = () => {
      const answer = displayResult(model, values);
      if (result.textContent !== answer) result.textContent = answer;
      for (const term of terms) {
        const { key, value, number, caption, spec, mark } = term;
        const text = term.format(values[key]);
        if (number.textContent !== text) number.textContent = text;
        if (value.textContent !== text) value.textContent = text;
        if (spec.ramp)
          caption.style.setProperty(
            '--level',
            `${(100 * (values[key] - spec.min)) / (spec.max - spec.min)}%`,
          );
        const input = mark.querySelector('input');
        if (input) {
          input.setAttribute('aria-valuenow', String(values[key]));
          input.setAttribute(
            'aria-valuetext',
            `${text}, ${model.result.label} ${answer}`,
          );
          if (input !== document.activeElement)
            input.value = String(values[key]);
        }
      }
      reset.disabled = entries.every(
        ([key, spec]) => values[key] === spec.initial,
      );
    };

    const active = (key?: string, reveal = false) => {
      for (const term of terms) {
        term.mark.toggleAttribute('data-active', key === term.key);
        term.mark.toggleAttribute('data-value', reveal && key === term.key);
        term.caption.toggleAttribute('data-active', key === term.key);
      }
    };
    for (const { key, mark, spec } of terms) {
      const { min, max, step = 1, label, unit } = spec;
      const editor = document.createElement('input');
      editor.className = 'term-editor';
      editor.inputMode = 'decimal';
      editor.role = 'spinbutton';
      editor.setAttribute('aria-label', unit ? `${label} (${unit})` : label);
      editor.setAttribute('aria-valuemin', String(min));
      editor.setAttribute('aria-valuemax', String(max));
      mark.append(editor);
      let initial = values[key];
      const change = (next: number, tick = false) => {
        const value = snapValue(next, spec);
        if (value === values[key]) return;
        if (tick) play(value === spec.initial ? 'home' : 'tick');
        values[key] = value;
        update();
      };
      editor.onfocus = () => {
        initial = values[key];
        active(key, true);
        editor.select();
      };
      editor.oninput = () => {
        const raw = editor.value.trim().replace(',', '.');
        if (raw && Number.isFinite(Number(raw))) change(Number(raw));
      };
      editor.onblur = () => {
        editor.value = String(values[key]);
        active();
      };
      editor.onkeydown = (event) => {
        const keys: Record<string, number> = {
          ArrowUp: values[key] + step,
          ArrowDown: values[key] - step,
          Home: min,
          End: max,
        };
        if (Object.hasOwn(keys, event.key)) {
          event.preventDefault();
          change(keys[event.key], true);
          editor.value = String(values[key]);
          editor.select();
        } else if (event.key === 'Enter' || event.key === 'Escape') {
          event.preventDefault();
          if (event.key === 'Escape') change(initial);
          editor.blur();
        }
      };
      mark.onpointerenter = (event) => {
        if (
          event.pointerType === 'mouse' &&
          !dragging &&
          !formula.matches(':focus-within')
        )
          active(key);
      };
      mark.onpointerleave = () => {
        if (!dragging && !formula.matches(':focus-within')) active();
      };
      mark.onpointerdown = (event) => {
        if (
          !event.isPrimary ||
          event.button !== 0 ||
          dragging ||
          event.target === editor
        )
          return;
        event.preventDefault();
        formula.querySelector<HTMLInputElement>('input:focus')?.blur();
        mark.setPointerCapture(event.pointerId);
        active(key);
        dragging = true;
        const start = values[key];
        const distance = Math.min(360, this.clientWidth * 0.8);
        const speed = event.shiftKey
          ? Math.min(step / 8, (max - min) / distance)
          : (max - min) / distance;
        let moved = false;
        mark.onpointermove = (move) => {
          if (move.pointerId !== event.pointerId) return;
          const dx = move.clientX - event.clientX;
          if (!moved && Math.abs(dx) < 3) return;
          if (!moved) active(key, true);
          moved = true;
          change(start + dx * speed, true);
        };
        mark.onpointerup = (up) => {
          if (up.pointerId === event.pointerId && !moved)
            editor.focus({ preventScroll: true });
        };
        mark.onlostpointercapture = () => {
          mark.onpointermove = null;
          mark.onpointerup = null;
          mark.onlostpointercapture = null;
          dragging = false;
          if (!formula.matches(':focus-within')) {
            active(
              event.pointerType === 'mouse' && mark.matches(':hover')
                ? key
                : undefined,
            );
          }
        };
      };
    }
    exposeEditors(formula);
    reset.addEventListener(
      'click',
      (event) => {
        play('home');
        for (const [key, spec] of entries) values[key] = spec.initial;
        update();
        if (event.detail === 0)
          formula.querySelector('input')?.focus({ preventScroll: true });
      },
      { signal },
    );
    update();
    this.toggleAttribute('data-ready', true);
  }

  disconnectedCallback() {
    this.#events?.abort();
    for (const node of this.querySelectorAll('.term-value, .term-editor'))
      node.remove();
    for (const mark of this.querySelectorAll('[data-active], [data-value]')) {
      mark.removeAttribute('data-active');
      mark.removeAttribute('data-value');
    }
    this.removeAttribute('data-ready');
  }
}

customElements.define('live-equation', LiveEquation);
