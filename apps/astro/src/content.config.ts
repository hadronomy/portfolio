import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { typography } from '~/components/mdx/typography';
import { tagNames } from '~/lib/tags';

const blog = defineCollection({
  loader: glob({ pattern: '*.mdx', base: './src/content/blog' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      description: z.string(),
      pubDate: z.coerce.date(),
      updatedDate: z.coerce.date().optional(),
      heroImage: image(),
      heroImageAlt: z.string().trim().min(1).optional(),
      typography: typography.optional(),
      tags: tagNames,
      state: z.enum(['published', 'draft']).default('draft'),
    }),
});

export const collections = { blog };
