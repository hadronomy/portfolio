import {
  autoUpdate,
  computePosition,
  flip,
  hide,
  inline,
  offset,
  shift,
  size,
} from '@floating-ui/dom';

const edge = 12;
const gap = 10;

// Measure the ink, not the full-width line highlights. Use the same margin
// for every name so adjacent hints never jump between sides of the code.
function marginLeft(sample: HTMLElement, hint: HTMLElement) {
  const box = sample.getBoundingClientRect();
  if (box.width < 560) return null;
  const limit = Math.min(
    box.right + 60,
    document.documentElement.clientWidth - edge,
  );
  const maxWidth = Number.parseFloat(getComputedStyle(hint).maxWidth);
  const lineHeight = Number.parseFloat(
    getComputedStyle(sample.querySelector('pre') ?? sample).lineHeight,
  );
  let right = box.left;
  for (const line of sample.querySelectorAll<HTMLElement>(
    ':scope > pre > code > .line',
  )) {
    if (line.offsetHeight > lineHeight + 1) return null;
    if (line.lastChild?.nodeType === Node.TEXT_NODE) return null;
    const end = line.lastElementChild;
    if (end) right = Math.max(right, end.getBoundingClientRect().right);
  }
  for (const note of sample.querySelectorAll(
    '.twoslash-query-line > .twoslash-popup-container',
  )) {
    right = Math.max(right, note.getBoundingClientRect().right);
  }
  const x = right + 20;
  return x + maxWidth <= limit ? x : null;
}

export function anchorHint(
  sample: HTMLElement,
  name: HTMLElement,
  hint: HTMLElement,
) {
  let active = true;
  let width = 0;
  let sampleWidth = 0;
  let margin: number | null = null;

  const stop = autoUpdate(name, hint, async () => {
    const viewport = document.documentElement.clientWidth;
    if (width !== viewport || sampleWidth !== sample.clientWidth) {
      sampleWidth = sample.clientWidth;
      width = viewport;
      margin = marginLeft(sample, hint);
    }
    const bounds = name.getBoundingClientRect();
    const beside = margin !== null;
    const { x, y, placement, middlewareData } = await computePosition(
      name,
      hint,
      {
        strategy: 'fixed',
        placement: beside ? 'right-start' : 'top',
        middleware: [
          inline(),
          margin !== null
            ? offset({ mainAxis: margin - bounds.right, crossAxis: -10 })
            : offset(gap),
          !beside && flip({ padding: edge }),
          shift({ padding: edge }),
          size({
            padding: edge,
            apply({ availableHeight, elements }) {
              elements.floating.style.setProperty(
                '--available-height',
                `${availableHeight}px`,
              );
            },
          }),
          hide(),
        ],
      },
    );
    if (!active) return;
    if (middlewareData.hide?.referenceHidden) {
      hint.hidePopover();
      return;
    }
    hint.style.left = `${x}px`;
    hint.style.top = `${y}px`;
    hint.style.setProperty(
      '--anchor-x',
      `${bounds.left + bounds.width / 2 - x}px`,
    );
    hint.style.setProperty(
      '--anchor-y',
      `${bounds.top + bounds.height / 2 - y}px`,
    );
    hint.dataset.side = beside ? 'right' : placement;
  });
  return () => {
    active = false;
    stop();
  };
}
