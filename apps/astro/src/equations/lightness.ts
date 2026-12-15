import { defineEquation } from '~/components/mdx/equation';

/** CIE L* for a luminance ratio Y/Yn expressed as a percentage. */
export function lightness(percent: number) {
  const ratio = percent / 100;
  const delta = 6 / 29;
  return ratio > delta ** 3
    ? 116 * Math.cbrt(ratio) - 16
    : (116 * ratio) / (3 * delta ** 2);
}

export default defineEquation({
  tex: String.raw`\term{result}{L^*} = 116\, f\!\left(\term{ratio}{\frac{Y}{Y_n}}\right) - 16`,
  inputs: {
    ratio: {
      label: 'Relative luminance',
      color: 'mint',
      unit: '%',
      min: 0,
      max: 100,
      initial: 18,
      step: 0.1,
      ramp: ['black', 'white'],
    },
  },
  result: { label: 'Lightness', color: 'sky' },
  calculate: ({ ratio }) => lightness(ratio),
});
