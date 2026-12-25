import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

export const collections = {
  panduan: defineCollection({
    loader: glob({ pattern: '*.md', base: './src/content/panduan' }),
    schema: z.object({ judul: z.string(), kelompok: z.string() }),
  }),
};
