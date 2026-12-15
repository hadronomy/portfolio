import { defineEquation } from '~/components/mdx/equation';

export default defineEquation({
  tex: String.raw`\term{result}{c} = \sqrt{\term{a}{a}^2 + \term{b}{b}^2}`,
  inputs: {
    a: {
      label: 'Side a',
      color: 'rose',
      min: 0,
      max: 10,
      step: 0.1,
      initial: 3,
    },
    b: {
      label: 'Side b',
      color: 'mint',
      min: 0,
      max: 10,
      step: 0.1,
      initial: 4,
    },
  },
  result: { label: 'Hypotenuse', color: 'sky', digits: 2 },
  calculate: ({ a, b }) => Math.hypot(a, b),
});
