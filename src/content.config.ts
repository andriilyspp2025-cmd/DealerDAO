import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';

const legal = defineCollection({
  loader: glob({
    pattern: '**/*.{md,mdx}',
    base: './src/content/legal'
  })
});

export const collections = { legal };
