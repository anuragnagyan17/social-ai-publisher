import { z } from 'zod';
import { Platform } from '@prisma/client';

export const createPostSchema = z.object({
  contentDraftId: z.string().min(1, 'contentDraftId is required'),
  platform: z.nativeEnum(Platform),
  scheduledAt: z.string().datetime().nullable().optional(),
});

export type CreatePostInput = z.infer<typeof createPostSchema>;
