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

// https://astro.build/config
export default defineConfig({
  // Канонічний URL сайту — береться з env (Netlify надає `URL`, локально `SITE_URL`)
  site: process.env.URL || process.env.SITE_URL || 'https://dealerdao.netlify.app',
  base,
  markdown: { rehypePlugins: pathPrefix ? [rebaseMarkdownLinks] : [] },
  integrations: [
    svelte(),
    tailwind({
      applyBaseStyles: false
    })
  ]
});
