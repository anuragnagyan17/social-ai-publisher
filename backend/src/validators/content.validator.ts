import { z } from 'zod';
import { Platform } from '@prisma/client';

const baseContentFields = {
  businessName: z.string().min(1, 'businessName is required'),
  industry: z.string().min(1, 'industry is required'),
  topic: z.string().min(1, 'topic is required'),
  targetAudience: z.string().min(1, 'targetAudience is required'),
  tone: z.string().min(1, 'tone is required'),
  platform: z.nativeEnum(Platform),
  businessProfileId: z.string().min(1).optional(),
};

export const generateContentSchema = z.object(baseContentFields);

export const regenerateContentSchema = z.object({
  ...baseContentFields,
  previousOutput: z.object({
    caption: z.string().min(1, 'previousOutput.caption is required'),
    hashtags: z.array(z.string()).min(1, 'previousOutput.hashtags is required'),
    cta: z.string().min(1, 'previousOutput.cta is required'),
  }),
});

export type GenerateContentInput = z.infer<typeof generateContentSchema>;
export type RegenerateContentInput = z.infer<typeof regenerateContentSchema>;

export const approveRejectSchema = z.object({
  comment: z.string().optional(),
});

export const editDraftSchema = z
  .object({
    caption: z.string().min(1, 'caption cannot be empty').optional(),
    hashtags: z.array(z.string().min(1)).optional(),
    cta: z.string().min(1, 'cta cannot be empty').optional(),
    comment: z.string().optional(),
  })
  .refine(
    (data) =>
      data.caption !== undefined ||
      data.hashtags !== undefined ||
      data.cta !== undefined,
    { message: 'At least one of caption, hashtags, or cta must be provided' },
  );

export type EditDraftInput = z.infer<typeof editDraftSchema>;
