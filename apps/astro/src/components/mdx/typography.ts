import { z } from 'astro/zod';
import { type Pen, penColor, pens } from '~/components/mdx/ink';

const hex = z.string().regex(/^#[\da-f]{6}$/i, 'Use a six-digit hex color');
const color = z.union([
  z.enum(Object.keys(pens) as Pen[]),
  z.strictObject({ light: hex, dark: hex }),
]);

export const inlineCode = z.strictObject({
  kind: z.enum(['inset', 'plain', 'ticks', 'pencil']).optional(),
  color: color.optional(),
});

export const articleLink = z.strictObject({
  kind: z.enum(['pencil', 'type', 'slip', 'favicon']).optional(),
  color: color.optional(),
});

export const quotation = z.strictObject({
  kind: z.enum(['quill', 'bracket', 'brace']).optional(),
  color: color.optional(),
});

export const typography = z.strictObject({
  code: inlineCode.optional(),
  link: articleLink.optional(),
  quote: quotation.optional(),
});

function themeColor(value: z.infer<typeof color>) {
  if (typeof value === 'string') {
    return penColor(value);
  }
  return `light-dark(${value.light}, ${value.dark})`;
}

// The browser paints one stroke per line, even when a link wraps mid-word.
function pencil(ink: string) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 12" preserveAspectRatio="none" style="color-scheme:light dark;color:${ink}" fill="currentColor"><path d="M1 7Q28 3 65 3.2T121 3Q157 3 196 1.8C201 1.7 201 5 197 5Q154 6.5 104 6T6 10Q-1 11 1 7Z"/><path opacity=".6" d="M18 10Q57 5 118 6L177 5Q186 5 183 6Q105 6 69 8Z"/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

export function typographyAttributes({
  code,
  link,
  quote,
}: z.infer<typeof typography>) {
  const ink = link?.color && themeColor(link.color);
  return {
    'data-link': link?.kind,
    'data-code': code?.kind,
    'data-quote': quote?.kind,
    style:
      code?.color || ink || quote?.color
        ? {
            '--link-ink': ink,
            '--link-stroke': ink && pencil(ink),
            '--inline-ink': code?.color && themeColor(code.color),
            '--quote-ink': quote?.color && themeColor(quote.color),
          }
        : undefined,
  };
}
