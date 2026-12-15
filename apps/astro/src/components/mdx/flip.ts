import { play } from '~/lib/sound';

let selected: HTMLButtonElement | undefined;

function flip(button?: HTMLButtonElement) {
  const close = button === selected;
  selected?.setAttribute('aria-pressed', 'false');
  selected = close ? undefined : button;
  selected?.setAttribute('aria-pressed', 'true');
  if (close && button?.matches(':hover')) {
    button.setAttribute('data-dismissed', '');
    button.addEventListener(
      'pointerleave',
      () => button.removeAttribute('data-dismissed'),
      { once: true },
    );
  }
}

document.addEventListener('click', (event) => {
  if (!(event.target instanceof Element)) return;
  const button = event.target.closest<HTMLButtonElement>('button[data-flip]');
  if (button) play(button === selected ? 'close' : 'open');
  flip(button ?? undefined);
});
document.addEventListener('focusin', (event) => {
  if (selected && event.target !== selected) flip();
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && selected) flip(selected);
});
document.addEventListener('astro:before-swap', () => flip());
