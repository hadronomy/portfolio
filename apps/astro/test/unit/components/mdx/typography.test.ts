import { expect, test } from 'vitest';
import { penColor, pens } from '~/components/mdx/ink';
import {
  inlineCode,
  typography,
  typographyAttributes,
} from '~/components/mdx/typography';

test('article defaults keep code and quotation ink independent', () => {
  const options = typography.parse({
    code: { kind: 'inset', color: { light: '#124c77', dark: '#bbddff' } },
    quote: { kind: 'brace', color: 'mint' },
  });
  expect(typographyAttributes(options)).toEqual({
    'data-code': 'inset',
    'data-quote': 'brace',
    style: {
      '--inline-ink': 'light-dark(#124c77, #bbddff)',
      '--quote-ink': penColor('mint'),
    },
  });
});

test.each(
  Object.entries(pens),
)('%s works for inline code and quotations', (color, { text, ink }) => {
  const options = typography.parse({ code: { color }, quote: { color } });
  const expected = `light-dark(${text}, ${ink})`;
  expect(typographyAttributes(options).style).toEqual({
    '--inline-ink': expected,
    '--quote-ink': expected,
  });
});

test('a color override leaves the article treatment in place', () => {
  const attrs = typographyAttributes({
    code: inlineCode.parse({ color: 'rose' }),
  });
  expect(attrs['data-code']).toBeUndefined();
  expect(attrs.style?.['--quote-ink']).toBeUndefined();
});

test.each([
  'slip',
  'favicon',
  'type',
  'pencil',
])('supports %s links independently of code and quotes', (kind) => {
  const attrs = typographyAttributes(
    typography.parse({ link: { kind, color: 'mint' } }),
  );
  expect(attrs['data-link']).toBe(kind);
  expect(attrs.style?.['--link-ink']).toBe(penColor('mint'));
  expect(attrs.style?.['--inline-ink']).toBeUndefined();
  expect(attrs.style?.['--quote-ink']).toBeUndefined();
});

test.each([
  { link: { kind: 'quill' } },
  { link: { color: 'blue' } },
  { code: { kind: 'quill' } },
  { quote: { color: 'skyblue' } },
  { code: { color: { light: '#123456' } } },
  { quote: { color: { light: '#123456', dark: 'white' } } },
  { quotes: { kind: 'bracket' } },
])('rejects invalid typography settings %o', (settings) => {
  expect(typography.safeParse(settings).success).toBe(false);
});
