import { Queue } from 'bullmq';
import IORedis from 'ioredis';

export const PUBLISH_QUEUE_NAME = 'publish-queue';

export interface PublishJobData {
  postId: string;
  publishJobId: string;
  idempotencyKey: string;
}

let queueInstance: Queue<PublishJobData> | null = null;

export const getRedisConnection = () => {
  const redisUrl = process.env.REDIS_URL;
  if (!redisUrl) {
    throw new Error('REDIS_URL environment variable is required');
  }

  const isTls = redisUrl.startsWith('rediss://');

  return new IORedis(redisUrl, {
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
    ...(isTls ? { tls: {} } : {}),
  });
};

export const getPublishQueue = (): Queue<PublishJobData> => {
  if (!queueInstance) {
    queueInstance = new Queue<PublishJobData>(PUBLISH_QUEUE_NAME, {
      connection: getRedisConnection(),
    });
  }
  return queueInstance;
};

export const enqueuePublishJob = async (
  data: PublishJobData,
  delayMs = 0,
) => {
  const queue = getPublishQueue();
  return queue.add('publish-post', data, {
    delay: delayMs > 0 ? delayMs : undefined,
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 1000,
    },
    removeOnComplete: false,
    removeOnFail: false,
  });
};
