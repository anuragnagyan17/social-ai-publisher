import request from 'supertest';
import jwt from 'jsonwebtoken';
import { PostStatus } from '@prisma/client';
import app from '../src/app';
import { prisma } from '../src/prisma/client';
import { queueOrSchedulePost } from '../src/services/post.service';
import { AppError } from '../src/middleware/error.middleware';

jest.mock('../src/queues/publish.queue', () => ({
  enqueuePublishJob: jest.fn().mockResolvedValue({ id: 'bull-1' }),
}));

jest.mock('../src/prisma/client', () => ({
  prisma: {
    contentDraft: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    approvalHistory: {
      create: jest.fn(),
      findMany: jest.fn(),
    },
    post: {
      create: jest.fn(),
    },
    publishJob: {
      create: jest.fn(),
      update: jest.fn(),
    },
  },
}));

const mockedPrisma = prisma as unknown as {
  contentDraft: {
    findUnique: jest.Mock;
    update: jest.Mock;
  };
  approvalHistory: {
    create: jest.Mock;
    findMany: jest.Mock;
  };
  post: {
    create: jest.Mock;
  };
  publishJob: {
    create: jest.Mock;
    update: jest.Mock;
  };
};

describe('Approval System & Publishing Guard', () => {
  const secret = 'test-jwt-secret';
  let authToken: string;

  beforeEach(() => {
    process.env.JWT_SECRET = secret;
    authToken = jwt.sign({ userId: 'user-1', email: 'demo@socialai.test' }, secret);
    jest.clearAllMocks();
  });

  describe('Publishing approval guard (queueOrSchedulePost)', () => {
    it('blocks publishing with 403 when ContentDraft is not APPROVED', async () => {
      mockedPrisma.contentDraft.findUnique.mockResolvedValueOnce({
        id: 'draft-1',
        businessProfileId: 'bp-1',
        platform: 'INSTAGRAM',
        caption: 'Unapproved caption',
        mediaUrl: null,
        status: PostStatus.DRAFT,
      });

      await expect(queueOrSchedulePost('draft-1')).rejects.toMatchObject({
        statusCode: 403,
      });
      await expect(
        (async () => {
          mockedPrisma.contentDraft.findUnique.mockResolvedValueOnce({
            id: 'draft-1',
            status: PostStatus.REJECTED,
          });
          return queueOrSchedulePost('draft-1');
        })(),
      ).rejects.toBeInstanceOf(AppError);
      expect(mockedPrisma.post.create).not.toHaveBeenCalled();
    });

    it('allows queuing a Post when ContentDraft is APPROVED', async () => {
      mockedPrisma.contentDraft.findUnique.mockResolvedValueOnce({
        id: 'draft-1',
        businessProfileId: 'bp-1',
        platform: 'INSTAGRAM',
        caption: 'Approved caption',
        mediaUrl: null,
        status: PostStatus.APPROVED,
      });
      mockedPrisma.post.create.mockResolvedValueOnce({
        id: 'post-1',
        status: PostStatus.QUEUED,
      });
      mockedPrisma.publishJob.create.mockResolvedValueOnce({
        id: 'job-1',
        status: PostStatus.QUEUED,
      });
      mockedPrisma.publishJob.update.mockResolvedValueOnce({
        id: 'job-1',
        bullJobId: 'bull-1',
        status: PostStatus.QUEUED,
      });

      const { post } = await queueOrSchedulePost('draft-1');
      expect(post.id).toBe('post-1');
      expect(post.status).toBe(PostStatus.QUEUED);
      expect(mockedPrisma.post.create).toHaveBeenCalledTimes(1);
    });
  });

  describe('Edit & ApprovalHistory trail', () => {
    it('creates a new ApprovalHistory entry on edit without losing previousContent', async () => {
      const originalCaption = 'Original caption\n\nOriginal CTA\n\n#Original';
      const updatedCaption = 'Updated caption\n\nUpdated CTA\n\n#Updated';

      mockedPrisma.contentDraft.findUnique.mockResolvedValueOnce({
        id: 'draft-1',
        caption: originalCaption,
        status: PostStatus.DRAFT,
      });
      mockedPrisma.contentDraft.update.mockResolvedValueOnce({
        id: 'draft-1',
        caption: updatedCaption,
        status: PostStatus.PENDING_APPROVAL,
      });
      mockedPrisma.approvalHistory.create.mockResolvedValueOnce({
        id: 'hist-1',
        contentDraftId: 'draft-1',
        reviewerId: 'user-1',
        action: 'EDIT',
        status: PostStatus.PENDING_APPROVAL,
        previousContent: originalCaption,
        newContent: updatedCaption,
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
      });

      const editRes = await request(app)
        .patch('/api/content/draft-1/edit')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          caption: 'Updated caption',
          cta: 'Updated CTA',
          hashtags: ['#Updated'],
        });

      expect(editRes.status).toBe(200);
      expect(editRes.body.success).toBe(true);
      expect(editRes.body.data.history.action).toBe('EDIT');
      expect(editRes.body.data.history.previousContent).toBe(originalCaption);
      expect(editRes.body.data.history.newContent).toBe(updatedCaption);

      mockedPrisma.contentDraft.findUnique.mockResolvedValueOnce({ id: 'draft-1' });
      mockedPrisma.approvalHistory.findMany.mockResolvedValueOnce([
        {
          id: 'hist-1',
          contentDraftId: 'draft-1',
          action: 'EDIT',
          previousContent: originalCaption,
          newContent: updatedCaption,
        },
      ]);

      const historyRes = await request(app)
        .get('/api/content/draft-1/history')
        .set('Authorization', `Bearer ${authToken}`);

      expect(historyRes.status).toBe(200);
      expect(historyRes.body.success).toBe(true);
      expect(historyRes.body.data).toHaveLength(1);
      expect(historyRes.body.data[0].previousContent).toBe(originalCaption);
    });
  });
});
