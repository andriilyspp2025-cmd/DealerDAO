import { defineConfig } from 'astro/config';
import svelte from '@astrojs/svelte';
import tailwind from '@astrojs/tailwind';

// https://astro.build/config
export default defineConfig({
  // Канонічний URL сайту — береться з env (Netlify надає `URL`, локально `SITE_URL`)
  site: process.env.URL || process.env.SITE_URL || 'https://dealerdao.netlify.app',
  integrations: [
    svelte(),
    tailwind({
      applyBaseStyles: false
    })
  ]
});
