import { expect, test } from 'vitest';
import { collectTags, tagNames, tagSlug } from '~/lib/tags';

test('tags are optional and keep the author’s spelling', () => {
  expect(tagNames.parse(undefined)).toEqual([]);
  expect(tagNames.parse([' CSS ', 'Type   design'])).toEqual([
    'CSS',
    'Type design',
  ]);
  expect(tagNames.safeParse(['CSS', 'css']).success).toBe(false);
  expect(tagNames.safeParse(['...']).success).toBe(false);
});

test.each([
  ['C++', 'c-plus-plus'],
  ['C#', 'c-sharp'],
  ['UI/UX', 'ui-ux'],
  ['Disen\u0303o', 'diseño'],
  ['Type design', 'type-design'],
])('keeps %s in one route segment', (name, slug) => {
  expect(tagSlug(name)).toBe(slug);
});

test('article tags keep their order and use counts from the visible archive', () => {
  const posts = [
    { data: { tags: ['Typography', 'CSS'] } },
    { data: { tags: ['css', 'Design'] } },
  ];
  expect(collectTags(posts).map((tag) => tag.name)).toEqual([
    'CSS',
    'Design',
    'Typography',
  ]);
  expect(collectTags(posts, posts[0].data.tags)).toEqual([
    { name: 'Typography', slug: 'typography', count: 1 },
    { name: 'CSS', slug: 'css', count: 2 },
  ]);
  expect(collectTags([])).toEqual([]);
});
