import { Job, Worker } from 'bullmq';
import { PostStatus } from '@prisma/client';
import { prisma } from '../prisma/client';
import {
  PUBLISH_QUEUE_NAME,
  PublishJobData,
  getRedisConnection,
} from '../queues/publish.queue';
import {
  PublishingProvider,
  defaultPublishingProvider,
} from '../services/publishingProvider.service';

export interface PublishJobLike {
  id?: string;
  data: PublishJobData;
  attemptsMade?: number;
  opts?: { attempts?: number };
}

export const processPublishJob = async (
  job: PublishJobLike,
  provider: PublishingProvider = defaultPublishingProvider,
) => {
  const { postId, publishJobId, idempotencyKey } = job.data;

  // Idempotency check: short-circuit if a job with this key already succeeded
  const alreadyPublished = await prisma.publishJob.findFirst({
    where: {
      idempotencyKey,
      status: PostStatus.PUBLISHED,
    },
  });

  if (alreadyPublished) {
    return { skipped: true, reason: 'already_published' };
  }

  const post = await prisma.post.findUnique({ where: { id: postId } });
  if (!post) {
    throw new Error(`Post ${postId} not found`);
  }

  const currentAttempt = (job.attemptsMade ?? 0) + 1;

  await prisma.post.update({
    where: { id: postId },
    data: { status: PostStatus.PROCESSING },
  });

  await prisma.publishJob.update({
    where: { id: publishJobId },
    data: {
      status: PostStatus.PROCESSING,
      attempts: currentAttempt,
    },
  });

  try {
    const result = await provider.publish({
      postId: post.id,
      platform: post.platform,
      caption: post.caption,
      mediaUrl: post.mediaUrl,
    });

    await prisma.post.update({
      where: { id: postId },
      data: {
        status: PostStatus.PUBLISHED,
        externalPostId: result.externalPostId,
        publishedAt: result.publishedAt,
      },
    });

    await prisma.publishJob.update({
      where: { id: publishJobId },
      data: {
        status: PostStatus.PUBLISHED,
        completedAt: result.publishedAt,
        lastError: null,
      },
    });

    return { skipped: false, externalPostId: result.externalPostId };
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : 'Unknown error';
    const maxAttempts = job.opts?.attempts ?? 3;
    const exhausted = currentAttempt >= maxAttempts;

    await prisma.publishJob.update({
      where: { id: publishJobId },
      data: {
        status: exhausted ? PostStatus.FAILED : PostStatus.QUEUED,
        lastError: errorMessage,
      },
    });

    if (exhausted) {
      await prisma.post.update({
        where: { id: postId },
        data: { status: PostStatus.FAILED },
      });
    }

    throw err;
  }
};

export const createPublishWorker = () => {
  const connection = getRedisConnection();

  const worker = new Worker<PublishJobData>(
    PUBLISH_QUEUE_NAME,
    async (job: Job<PublishJobData>) => processPublishJob(job),
    { connection },
  );

  worker.on('ready', () => {
    console.log('BullMQ publishWorker connected and ready');
  });

  worker.on('failed', (job, err) => {
    console.error(`Publish job ${job?.id} failed:`, err.message);
  });

  return { worker, connection };
};
