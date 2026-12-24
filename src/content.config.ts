import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { docsSchema } from '@astrojs/starlight/schema';
import { z } from 'astro/zod';

// Astro 的 YAML 解析会把 2026-12-24 解析成 Date，这里统一转回 YYYY-MM-DD 字符串
const dateString = z
  .union([z.string(), z.date()])
  .transform((v) => (typeof v === 'string' ? v : v.toISOString().slice(0, 10)));

export const collections = {
  docs: defineCollection({
    loader: glob({ base: './content', pattern: '**/[^_]*.{md,mdx}' }),
    schema: docsSchema({
      extend: z.object({
        id: z.string().optional(),
        summary: z.string().optional(),
        kind: z.enum(['faq', 'guide', 'notice', 'essay']).optional(),
        category: z
          .enum(['entrance', 'study', 'campus', 'life', 'policy', 'about'])
          .optional(),
        tags: z.array(z.string()).optional(),
        audience: z.array(z.string()).optional(),
        dept: z.string().optional(),
        updated_at: dateString.optional(),
        expires_at: dateString.nullable().optional(),
        verified_by: z.string().optional(),
        source_url: z.string().optional(),
        source_title: z.string().optional(),
        status: z.enum(['draft', 'reviewed', 'deprecated']).optional(),
        related: z.array(z.string()).optional(),
      }),
    }),
  }),
};
