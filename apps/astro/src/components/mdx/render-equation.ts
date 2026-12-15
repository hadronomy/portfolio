import { renderToString } from 'katex';
import type { Equation } from '~/components/mdx/equation';
import { penColor } from '~/components/mdx/ink';

// KaTeX keeps the original symbols in MathML. Only its visual layer
// gets editable terms.
export function renderEquation(equation: Equation) {
  const { inputs, result, tex } = equation;
  const terms = { ...inputs, result };
  const colors = Object.fromEntries(
    Object.entries(terms).map(([key, term]) => [
      `--term-${key}`,
      penColor(term.color),
    ]),
  );
  const used = new Set<string>();
  const formula = renderToString(tex, {
    displayMode: true,
    macros: {
      // Group the term so KaTeX puts operator spacing outside the editable span.
      '\\term': String.raw`{\htmlData{term=#1}{\htmlStyle{color:var(--term-#1)}{#2}}}`,
    },
    strict: (code) => (code === 'htmlExtension' ? 'ignore' : 'error'),
    trust: (ctx) => {
      if (ctx.command === '\\htmlStyle')
        return Object.keys(colors).some(
          (key) => ctx.style === `color:var(${key})`,
        );
      if (ctx.command !== '\\htmlData') return false;
      const key = ctx.attributes['data-term'];
      if (Object.keys(ctx.attributes).length !== 1 || !key) return false;
      if (!Object.hasOwn(terms, key))
        throw new Error(
          `Unknown term "${key}". Choose ${Object.keys(terms).join(', ')}.`,
        );
      used.add(key);
      return true;
    },
  });
  for (const key of Object.keys(terms)) {
    if (!used.has(key)) throw new Error(`Missing \\term{${key}} in "${tex}".`);
  }

  return { colors, formula };
}
