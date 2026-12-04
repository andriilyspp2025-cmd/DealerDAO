import { readdir, readFile, writeFile } from 'node:fs/promises';
import { defineConfig } from 'astro/config';
import svelte from '@astrojs/svelte';
import tailwind from '@astrojs/tailwind';

const base = process.env.SITE_BASE || '/';
const pathPrefix = base.replace(/\/$/, '');

function rebaseMarkdownLinks() {
  function visit(node) {
    const href = node.properties?.href;
    if (node.tagName === 'a' && typeof href === 'string' && href.startsWith('/') && !href.startsWith('//')) {
      node.properties.href = pathPrefix + href;
    }
    node.children?.forEach(visit);
  }
  return visit;
}

function islandStylesInHead() {
  // Astro writes the island display rule before the first island. The static
  // build moves that rule into the document head to keep the HTML conforming.
  const style = '<style>astro-island,astro-slot,astro-static-slot{display:contents}</style>';
  return {
    name: 'island-styles-in-head',
    hooks: {
      'astro:build:done': async ({ dir }) => {
        const paths = await readdir(dir, { recursive: true });
        await Promise.all(paths.filter((path) => path.endsWith('.html')).map(async (path) => {
          const file = new URL(path, dir);
          const html = await readFile(file, 'utf8');
          if (!html.includes(style) || !html.includes('</head>')) return;
          await writeFile(file, html.replace(style, '').replace('</head>', `${style}</head>`));
        }));
      },
    },
  };
}

// https://astro.build/config
export default defineConfig({
  // Канонічний URL сайту — береться з env (Netlify надає `URL`, локально `SITE_URL`)
  site: process.env.URL || process.env.SITE_URL || 'https://dealerdao.netlify.app',
  base,
  prefetch: { prefetchAll: false },
  markdown: { rehypePlugins: pathPrefix ? [rebaseMarkdownLinks] : [] },
  integrations: [
    svelte(),
    islandStylesInHead(),
    tailwind({
      applyBaseStyles: false
    })
  ]
});
