import { unified } from '@astrojs/markdown-remark';
import mdx from '@astrojs/mdx';
import node from '@astrojs/node';
import react from '@astrojs/react';
import vercel from '@astrojs/vercel';
import { transformerTwoslash } from '@shikijs/twoslash';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';
import icon from 'astro-icon';
import {
  rehypeCode,
  rehypeCodeDefaultOptions,
} from 'fumadocs-core/mdx-plugins';
import { rehypeAccessibleEmojis } from 'rehype-accessible-emojis';
import rehypeKatex from 'rehype-katex';
import remarkGemoji from 'remark-gemoji';
import remarkMath from 'remark-math';
import preserveDirectives from 'rollup-preserve-directives';
import portrait from './integrations/portrait.mjs';
import startIntegration from './integrations/start.mjs';

import { articleTwoslash } from './plugins/article-twoslash.mjs';
import { rehypeMarkCodeBlocks } from './plugins/rehype-mark-code-blocks.mjs';
import { seoSitemap } from './plugins/seo-sitemap.mjs';
import { SITE_URL } from './src/consts';
import { defaultLocale, locales } from './src/i18n/locales';

export default defineConfig({
  site: SITE_URL,
  trailingSlash: 'ignore',
  i18n: {
    defaultLocale,
    locales: [...locales],
    routing: { prefixDefaultLocale: false },
  },
  // Every POST this site serves is the Start app's, and it checks origins
  // itself: server functions refuse cross-origin calls and sign-in has its
  // own CSRF checks. Astro's check would also refuse the form-encoded token
  // requests agents send to sign in, which carry no Origin.
  security: { checkOrigin: false },
  adapter: process.env.VERCEL ? vercel() : node({ mode: 'standalone' }),
  markdown: {
    syntaxHighlight: false,
    processor: unified({
      remarkPlugins: [remarkGemoji, remarkMath],
      rehypePlugins: [
        rehypeAccessibleEmojis,
        rehypeKatex,
        [
          rehypeCode,
          {
            themes: {
              light: 'catppuccin-latte',
              dark: 'catppuccin-mocha',
            },
            colorReplacements: {
              '#fe640b': '#326368',
              '#fab387': '#a0d4da',
              '#df8e1d': '#4c4f69',
              '#f9e2af': '#d7e0ed',
              '#7c7f93': '#606474',
              '#179299': '#15696d',
              '#40a02b': '#337422',
              '#ea76cb': '#9b4884',
              '#e64553': '#58435c',
              '#eba0ac': '#e3d8e6',
              '#cba6f7': '#c1b6ed',
              '#8839ef': '#634a96',
              '#1e66f5': '#285fa5',
            },
            icon: false,
            // Passing this key replaces fumadocs' defaults rather than extending
            // them, so the notation transformers are re-listed here.
            transformers: [
              ...rehypeCodeDefaultOptions.transformers,
              {
                name: 'article:code',
                pre(node) {
                  node.properties['data-language'] = this.options.lang;
                  node.properties['data-lines'] = this.lines.length;
                },
              },
              // Only blocks tagged ```ts twoslash pay the type-checking cost.
              transformerTwoslash({
                explicitTrigger: true,
                renderer: articleTwoslash,
              }),
            ],
          },
        ],
        rehypeMarkCodeBlocks,
      ],
    }),
  },
  integrations: [
    portrait(),
    startIntegration(),
    // MDX probes components by calling them. Let React claim components with hooks first.
    react(),
    mdx(),
    seoSitemap(),
    // No `include`: astro-icon loads every installed `@iconify-json/*` pack
    // whole unless a collection names a subset, so the dependency list is
    // already the set of collections. Listing them here as `['*']` restates it
    // and goes stale the moment one is added.
    icon(),
  ],
  vite: {
    // Astro check and build optimize a smaller module graph. Keep them from
    // replacing dependencies that the running dev server still serves.
    cacheDir: `node_modules/.vite/astro-${process.env.NODE_ENV}`,
    plugins: [tailwindcss(), preserveDirectives()],
    optimizeDeps: {
      // Vite's client scan skips scripts inside .astro files. Discover these
      // imports before the first page loads so the toolbar keeps its URL.
      include: [
        '@nanostores/persistent',
        '@tanstack/hotkeys',
        'motion',
        'astro/virtual-modules/transitions-*.js',
      ],
      exclude: ['takumi-pdf', 'takumi-js'],
    },
    ssr: {
      // Start and the CV renderer load these modules at runtime, so this
      // package declares them as dependencies as well as SSR externals.
      external: [
        'takumi-pdf',
        'takumi-js',
        '@electric-sql/pglite',
        'pg',
        '@atproto/oauth-client-node',
        '@embedpdf/engines',
        '@embedpdf/pdfium',
        'sharp',
      ],
      noExternal: ['fumadocs-ui'],
    },
    resolve: {
      // Motion pulls React in through its own pre-bundled copy in dev, which
      // hands an island a second React and breaks every hook it calls.
      dedupe: ['react', 'react-dom'],
    },
  },
});
