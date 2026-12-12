import crypto from 'crypto';
import { Platform, PostStatus } from '@prisma/client';
import { prisma } from '../prisma/client';
import { AppError } from '../middleware/error.middleware';
import { enqueuePublishJob } from '../queues/publish.queue';

export const generateIdempotencyKey = (
  postId: string,
  platform: Platform,
  version = 1,
): string => {
  return crypto
    .createHash('sha256')
    .update(`${postId}:${platform}:v${version}`)
    .digest('hex');
};

export const queueOrSchedulePost = async (
  contentDraftId: string,
  scheduledAt?: Date | null,
  platformOverride?: Platform,
) => {
  const draft = await prisma.contentDraft.findUnique({
    where: { id: contentDraftId },
  });

  if (!draft) {
    throw new AppError('Content draft not found', 404);
  }

  if (draft.status !== PostStatus.APPROVED) {
    throw new AppError(
      'Content draft must be APPROVED before it can be queued or scheduled for publishing',
      403,
    );
  }

  const now = Date.now();
  const delayMs =
    scheduledAt && scheduledAt.getTime() > now
      ? scheduledAt.getTime() - now
      : 0;
  const targetStatus = delayMs > 0 ? PostStatus.SCHEDULED : PostStatus.QUEUED;
  const platform = platformOverride ?? draft.platform;

  const post = await prisma.post.create({
    data: {
      businessProfileId: draft.businessProfileId,
      contentDraftId: draft.id,
      platform,
      caption: draft.caption,
      mediaUrl: draft.mediaUrl,
      status: targetStatus,
      scheduledAt: scheduledAt ?? null,
    },
  });

  const idempotencyKey = generateIdempotencyKey(post.id, platform, 1);

  const publishJob = await prisma.publishJob.create({
    data: {
      postId: post.id,
      idempotencyKey,
      status: targetStatus,
      scheduledAt: scheduledAt ?? null,
    },
  });

  const bullJob = await enqueuePublishJob(
    {
      postId: post.id,
      publishJobId: publishJob.id,
      idempotencyKey,
    },
    delayMs,
  );

  const updatedJob = await prisma.publishJob.update({
    where: { id: publishJob.id },
    data: { bullJobId: bullJob.id ? String(bullJob.id) : null },
  });

  return { post, publishJob: updatedJob };
};

export const getPostJobDetails = async (postId: string) => {
  const post = await prisma.post.findUnique({
    where: { id: postId },
    include: {
      publishJobs: {
        orderBy: { createdAt: 'desc' },
      },
    },
  });

  if (!post) {
    throw new AppError('Post not found', 404);
  }

  return {
    postId: post.id,
    status: post.status,
    platform: post.platform,
    scheduledAt: post.scheduledAt,
    publishedAt: post.publishedAt,
    externalPostId: post.externalPostId,
    jobs: post.publishJobs,
  };
};
