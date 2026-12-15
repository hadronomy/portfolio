import type { Pen } from '~/components/mdx/ink';

interface Term {
  label: string;
  color: Pen;
  unit?: string;
}

interface Parameter extends Term {
  min: number;
  max: number;
  initial: number;
  step?: number;
  ramp?: readonly [string, string];
}

type Parameters = Record<string, Parameter>;
type Values<T> = { [K in keyof T]: number };

export interface Equation<T extends Parameters = Parameters> {
  tex: string;
  inputs: T;
  result: Term & { digits?: number };
  calculate(values: Values<T>): number;
}

export function defineEquation<T extends Parameters>(equation: Equation<T>) {
  const { inputs, result } = equation;
  if (!Object.keys(inputs).length)
    throw new Error('An interactive equation needs an input.');
  for (const [name, { min, max, initial, step = 1 }] of Object.entries(
    inputs,
  )) {
    if (name === 'result' || !/^[a-zA-Z][a-zA-Z0-9]*$/.test(name))
      throw new Error(
        `Invalid equation input "${name}". Use a name such as "radius".`,
      );
    const steps = (initial - min) / step;
    if (
      ![min, max, initial, step, steps].every(Number.isFinite) ||
      min >= max ||
      initial < min ||
      initial > max ||
      step <= 0 ||
      Math.abs(steps - Math.round(steps)) > 1e-8
    )
      throw new Error(`Check the bounds, step and initial value of "${name}".`);
  }
  const digits = result.digits ?? 1;
  if (!Number.isInteger(digits) || digits < 0 || digits > 12)
    throw new Error('Use 0–12 decimal places for the result.');
  return equation;
}

function decimalPlaces(value: number) {
  const [base, power = '0'] = String(value).split('e');
  return Math.max(0, (base.split('.')[1]?.length ?? 0) - Number(power));
}

// A decimal point must stay in the same place while the pointer crosses
// an integer. Both the step and its origin determine the precision.
export function inputFormat({ min, max, step = 1, unit = '' }: Parameter) {
  const digits = Math.min(
    100,
    Math.max(decimalPlaces(min), decimalPlaces(step)),
  );
  const format = (value: number) => value.toFixed(digits) + unit;
  const sample = format(Math.max(Math.abs(min), Math.abs(max)));
  return { format, sample: min < 0 ? `-${sample}` : sample };
}

export function displayResult(equation: Equation, values: Values<Parameters>) {
  const value = equation.calculate(values);
  const { unit = '', digits = 1 } = equation.result;
  return Number.isFinite(value) ? value.toFixed(digits) + unit : 'Undefined';
}

const equations = import.meta.glob<Equation>('/src/equations/*.ts', {
  import: 'default',
});

export async function loadEquation(name: string) {
  const load = equations[`/src/equations/${name}.ts`];
  if (!load)
    throw new Error(
      `Unknown equation "${name}". Add src/equations/${name}.ts.`,
    );
  return load();
}

export function snapValue(value: number, { min, max, step = 1 }: Parameter) {
  const count = Math.floor((max - min) / step + 1e-9);
  const index = Math.min(count, Math.max(0, Math.round((value - min) / step)));
  return Number((min + index * step).toPrecision(14));
}
