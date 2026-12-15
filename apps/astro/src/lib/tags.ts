import { z } from 'astro/zod';

export const tagNames = z
  .array(
    z
      .string()
      .trim()
      .regex(/[\p{L}\p{N}]/u, 'A tag needs a letter or number'),
  )
  .default([])
  .transform((names) =>
    names.map((name) => name.normalize().replace(/\s+/gu, ' ')),
  )
  .refine(
    (names) => new Set(names.map(tagSlug)).size === names.length,
    'Duplicate article tag',
  );

export function tagSlug(name: string) {
  return name
    .normalize()
    .toLowerCase()
    .replaceAll('+', '-plus')
    .replaceAll('#', '-sharp')
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, '-')
    .replace(/^-|-$/g, '');
}

export function tagUrl(slug: string) {
  return `/blog/tag/${slug}/`;
}

export interface Tag {
  name: string;
  slug: string;
  count: number;
}

// Call with the same visible posts as the archive so draft tags stay private.
export function collectTags(
  posts: { data: { tags: string[] } }[],
  names?: string[],
): Tag[] {
  const tags = new Map<string, Tag>();
  for (const post of posts) {
    for (const name of post.data.tags) {
      const slug = tagSlug(name);
      const tag = tags.get(slug);
      if (tag) tag.count++;
      else tags.set(slug, { name, slug, count: 1 });
    }
  }
  if (names)
    return names.map((name) => {
      const tag = tags.get(tagSlug(name));
      if (!tag) throw new Error(`No articles found for tag "${name}"`);
      return tag;
    });
  return [...tags.values()].sort((a, b) => a.name.localeCompare(b.name, 'en'));
}
