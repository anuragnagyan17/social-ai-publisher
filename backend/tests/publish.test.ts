import { PostStatus, Platform } from '@prisma/client';
import { processPublishJob } from '../src/jobs/publishWorker';
import { prisma } from '../src/prisma/client';
import { PublishingProvider } from '../src/services/publishingProvider.service';

jest.mock('../src/prisma/client', () => ({
  prisma: {
    publishJob: {
      findFirst: jest.fn(),
      update: jest.fn(),
    },
    post: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
  },
}));

const mockedPrisma = prisma as unknown as {
  publishJob: {
    findFirst: jest.Mock;
    update: jest.Mock;
  };
  post: {
    findUnique: jest.Mock;
    update: jest.Mock;
  };
};

describe('Publish Worker (idempotency & retries)', () => {
  const baseJobData = {
    postId: 'post-1',
    publishJobId: 'job-1',
    idempotencyKey: 'idem-key-123',
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('short-circuits duplicate jobs when idempotencyKey already succeeded', async () => {
    mockedPrisma.publishJob.findFirst.mockResolvedValueOnce({
      id: 'job-0',
      idempotencyKey: 'idem-key-123',
      status: PostStatus.PUBLISHED,
    });

    const mockProvider: PublishingProvider = {
      publish: jest.fn(),
    };

    const result = await processPublishJob(
      { data: baseJobData, attemptsMade: 0, opts: { attempts: 3 } },
      mockProvider,
    );

    expect(result).toEqual({ skipped: true, reason: 'already_published' });
    expect(mockProvider.publish).not.toHaveBeenCalled();
    expect(mockedPrisma.post.update).not.toHaveBeenCalled();
  });

  it('retries on transient failure and succeeds on subsequent attempt', async () => {
    mockedPrisma.publishJob.findFirst.mockResolvedValue(null);
    mockedPrisma.post.findUnique.mockResolvedValue({
      id: 'post-1',
      platform: Platform.INSTAGRAM,
      caption: 'Hello world',
      mediaUrl: null,
    });

    const mockProvider: PublishingProvider = {
      publish: jest
        .fn()
        .mockRejectedValueOnce(new Error('Transient 503'))
        .mockResolvedValueOnce({
          externalPostId: 'ig_mock_post-1_123',
          publishedAt: new Date('2026-01-01T00:00:00.000Z'),
        }),
    };

    // Attempt 1 fails (not exhausted)
    await expect(
      processPublishJob(
        { data: baseJobData, attemptsMade: 0, opts: { attempts: 3 } },
        mockProvider,
      ),
    ).rejects.toThrow('Transient 503');

    expect(mockedPrisma.post.update).not.toHaveBeenCalledWith(
      expect.objectContaining({
        data: { status: PostStatus.FAILED },
      }),
    );

    // Attempt 2 succeeds
    const result = await processPublishJob(
      { data: baseJobData, attemptsMade: 1, opts: { attempts: 3 } },
      mockProvider,
    );

    expect(result).toEqual({
      skipped: false,
      externalPostId: 'ig_mock_post-1_123',
    });
    expect(mockedPrisma.post.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'post-1' },
        data: expect.objectContaining({
          status: PostStatus.PUBLISHED,
          externalPostId: 'ig_mock_post-1_123',
        }),
      }),
    );
  });

  it('marks Post and PublishJob as FAILED only after all 3 attempts are exhausted', async () => {
    mockedPrisma.publishJob.findFirst.mockResolvedValue(null);
    mockedPrisma.post.findUnique.mockResolvedValue({
      id: 'post-1',
      platform: Platform.FACEBOOK,
      caption: 'Hello world',
      mediaUrl: null,
    });

    const mockProvider: PublishingProvider = {
      publish: jest.fn().mockRejectedValue(new Error('Permanent API error')),
    };

    // Attempt 3 (attemptsMade = 2, max = 3)
    await expect(
      processPublishJob(
        { data: baseJobData, attemptsMade: 2, opts: { attempts: 3 } },
        mockProvider,
      ),
    ).rejects.toThrow('Permanent API error');

    expect(mockedPrisma.publishJob.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'job-1' },
        data: expect.objectContaining({
          status: PostStatus.FAILED,
          lastError: 'Permanent API error',
        }),
      }),
    );

    expect(mockedPrisma.post.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'post-1' },
        data: { status: PostStatus.FAILED },
      }),
    );
  });
});
