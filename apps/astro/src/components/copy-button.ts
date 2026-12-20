import { writeClipboard } from '~/lib/clipboard';
import { play } from '~/lib/sound';

// Clipboard permission prompts can resolve out of order. Only the latest result owns the check.
const attempts = new WeakMap<HTMLElement, symbol>();
const timers = new WeakMap<HTMLElement, number>();

export const copyTextFor = (button: HTMLElement): string | null => {
  const literal = button.dataset.copyValue;
  if (literal !== undefined) return literal;

  const selector = button.dataset.copyFrom;
  const source = selector
    ? button.parentElement?.querySelector(selector)
    : null;
  if (!source) return null;

  /*
    Read from a clone, because `strip` exists to drop things that are inside
    the source but are not part of what the reader means to copy — a code
    block's type popups sit in the markup between the tokens, so their text
    would otherwise land in the middle of every copied line.
  */
  const clone = source.cloneNode(true) as HTMLElement;
  const strip = button.dataset.copyStrip;
  if (strip) for (const noise of clone.querySelectorAll(strip)) noise.remove();

  return clone.textContent ?? '';
};

export async function copyFromButton(button: HTMLElement, pointer: boolean) {
  const text = copyTextFor(button);
  if (text === null) return;

  const attempt = Symbol();
  attempts.set(button, attempt);
  const copied = await writeClipboard(text);
  if (!button.isConnected || attempts.get(button) !== attempt) return;

  window.clearTimeout(timers.get(button));
  const swap = button.querySelector<HTMLElement>('.t-icon-swap');
  const reset = () => {
    if (swap) swap.dataset.state = 'a';
    button.setAttribute('aria-label', button.dataset.copyLabel ?? 'Copy');
    timers.delete(button);
  };

  if (swap) swap.toggleAttribute('data-instant', !pointer);
  if (copied) {
    if (swap) swap.dataset.state = 'b';
    button.setAttribute('aria-label', button.dataset.copiedLabel ?? 'Copied');
    timers.set(
      button,
      window.setTimeout(reset, Number(button.dataset.copyReset)),
    );
  } else {
    reset();
  }

  // A listener that presents its own feedback can take over the sound.
  const defaultFeedback = button.dispatchEvent(
    new CustomEvent('copy-result', {
      bubbles: true,
      cancelable: true,
      detail: { copied, pointer },
    }),
  );
  if (defaultFeedback && copied) play('success');
}
