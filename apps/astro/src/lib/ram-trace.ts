// The sample that "ram init sums" writes to src/main.ram.
export const program = [
  ['', 'reg', 'sum'],
  ['next:', 'read', '0'],
  ['', 'jzero', 'done'],
  ['', 'add', 'sum'],
  ['', 'store', 'sum'],
  ['', 'jump', 'next'],
  ['done:', 'write', 'sum'],
  ['', 'halt', ''],
] as const;

export function trace(a: number, b: number) {
  let sum = 0;
  let r0 = 0;
  let output = '—';
  let cursor = 0;
  const snapshot = (line: number, note: string) => ({
    line,
    note,
    r0,
    sum,
    output,
    cursor,
  });
  const states = [
    snapshot(0, 'The sum register starts at zero. Read the first input next.'),
  ];
  for (const n of [a, b, 0]) {
    cursor++;
    r0 = n;
    states.push(snapshot(1, `Read ${n} into R0, the accumulator.`));
    states.push(
      snapshot(
        2,
        n
          ? `${n} is nonzero. Continue to the addition.`
          : 'R0 is zero. Jump to done and skip the addition.',
      ),
    );
    if (n === 0) break;
    r0 += sum;
    states.push(
      snapshot(
        3,
        `R0 becomes ${n} + ${sum} = ${r0}. The sum register still holds ${sum}.`,
      ),
    );
    sum = r0;
    states.push(
      snapshot(4, `Copy ${sum} from R0 into sum before the next read.`),
    );
    states.push(snapshot(5, 'Jump back to next to read another number.'));
  }
  output = `[${sum}]`;
  states.push(snapshot(6, `Write the value in sum, ${sum}, to the output.`));
  states.push(
    snapshot(7, `The program stopped at the first zero. The result is ${sum}.`),
  );
  return states;
}
