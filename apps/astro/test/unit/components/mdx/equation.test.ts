import { expect, test } from 'vitest';
import {
  defineEquation,
  displayResult,
  inputFormat,
  loadEquation,
  snapValue,
} from '~/components/mdx/equation';
import { renderEquation } from '~/components/mdx/render-equation';
import triangle from '~/equations/hypotenuse';
import luminosity, { lightness } from '~/equations/lightness';

test('a named equation loads with its own inputs and formatting', async () => {
  const model = await loadEquation('hypotenuse');
  expect(displayResult(model, { a: 3, b: 4 })).toBe('5.00');
  expect(displayResult(model, { a: 0, b: 4 })).toBe('4.00');
  await expect(loadEquation('missing')).rejects.toThrow('Unknown equation');
});

test('the CIE curve is continuous at the change from linear to cube root', () => {
  const threshold = 100 * (6 / 29) ** 3;
  expect(lightness(0)).toBe(0);
  expect(lightness(threshold - 1e-8)).toBeCloseTo(8, 6);
  expect(lightness(threshold + 1e-8)).toBeCloseTo(8, 6);
  expect(displayResult(luminosity, { ratio: 18 })).toBe('49.5');
  expect(lightness(100)).toBe(100);
});

test('a repeated term shares its input and keeps MathML', () => {
  const { formula } = renderEquation({
    ...triangle,
    tex: String.raw`\term{result}{c} = \sqrt{\term{a}{a}\term{a}{a} + \term{b}{b}^2}`,
  });
  expect(formula.match(/data-term="a"/g)).toHaveLength(2);
  expect(formula).toContain('<math');
  expect(formula).toContain('<msqrt>');
});

test('the renderer rejects a missing input', () => {
  expect(() =>
    renderEquation({
      ...triangle,
      tex: String.raw`\term{result}{c}=\term{a}{a}`,
    }),
  ).toThrow('Missing \\term{b}');
});

test.each([
  { step: 0 },
  { max: 0 },
  { initial: 12 },
  { step: 2 },
  { min: Number.NaN },
])('rejects invalid input settings %o', (overrides) => {
  expect(() =>
    defineEquation({
      ...triangle,
      inputs: { ...triangle.inputs, a: { ...triangle.inputs.a, ...overrides } },
    }),
  ).toThrow('initial value of "a"');
});

test('rejects undeclared terms even when all required terms are present', () => {
  expect(() =>
    renderEquation({
      ...triangle,
      tex: triangle.tex + String.raw`+\term{extra}{d}`,
    }),
  ).toThrow('Unknown term "extra"');
});

test('dragging, typing and arrow keys use the same decimal steps', () => {
  const scale = { ...triangle.inputs.a, min: -0.5, max: 1, step: 0.2 };
  expect(snapValue(-2, scale)).toBe(-0.5);
  expect(snapValue(0.13, scale)).toBe(0.1);
  expect(snapValue(0.1 + 0.2, scale)).toBe(0.3);
  expect(snapValue(2, scale)).toBe(0.9);
});

test('a whole step retains the same fractional digits as its neighbours', () => {
  const { format, sample } = inputFormat(luminosity.inputs.ratio);
  expect([9.9, 10, 10.1, 100].map(format)).toEqual([
    '9.9%',
    '10.0%',
    '10.1%',
    '100.0%',
  ]);
  expect(sample).toBe('100.0%');
});

test('the sample includes the sign and precision of a fractional origin', () => {
  const { format, sample } = inputFormat({
    ...triangle.inputs.a,
    min: -0.05,
    step: 0.1,
  });
  expect(format(0.15)).toBe('0.15');
  expect(sample).toBe('-10.00');
});
