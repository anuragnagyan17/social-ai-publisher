import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../src/app';
import { prisma } from '../src/prisma/client';

const mockGenerateContent = jest.fn();

jest.mock('@google/generative-ai', () => ({
  GoogleGenerativeAI: jest.fn().mockImplementation(() => ({
    getGenerativeModel: jest.fn().mockReturnValue({
      generateContent: mockGenerateContent,
    }),
  })),
}));

jest.mock('../src/prisma/client', () => ({
  prisma: {
    businessProfile: {
      findFirst: jest.fn(),
      create: jest.fn(),
    },
    contentDraft: {
      create: jest.fn(),
    },
  },
}));

const mockedPrisma = prisma as unknown as {
  businessProfile: {
    findFirst: jest.Mock;
    create: jest.Mock;
  };
  contentDraft: {
    create: jest.Mock;
  };
};

describe('Content API (/api/content)', () => {
  const secret = 'test-jwt-secret';
  let authToken: string;

  const validPayload = {
    businessName: 'Acme Coffee',
    industry: 'Food & Beverage',
    topic: 'Autumn espresso blend',
    targetAudience: 'Coffee enthusiasts',
    tone: 'Warm and inviting',
    platform: 'INSTAGRAM',
  };

  beforeEach(() => {
    process.env.JWT_SECRET = secret;
    authToken = jwt.sign({ userId: 'user-1', email: 'demo@socialai.test' }, secret);
    jest.clearAllMocks();

    mockedPrisma.businessProfile.findFirst.mockResolvedValue({ id: 'bp-1' });
    mockedPrisma.contentDraft.create.mockResolvedValue({
      id: 'draft-1',
      status: 'PENDING_APPROVAL',
    });
  });

  it('generates content via Gemini and persists a DRAFT', async () => {
    process.env.AI_API_KEY = 'test-gemini-key';
    mockGenerateContent.mockResolvedValueOnce({
      response: {
        text: () =>
          JSON.stringify({
            caption: 'Sip into autumn with our new espresso blend at Acme Coffee.',
            hashtags: ['#AcmeCoffee', '#AutumnBlend', '#EspressoLovers'],
            cta: 'Visit us today to try a cup.',
          }),
      },
    });

    const res = await request(app)
      .post('/api/content/generate')
      .set('Authorization', `Bearer ${authToken}`)
      .send(validPayload);

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.draftId).toBe('draft-1');
    expect(res.body.data.status).toBe('PENDING_APPROVAL');
    expect(res.body.data.flagged).toBe(false);
    expect(res.body.data.flaggedReasons).toEqual([]);
    expect(res.body.data.content.hashtags).toHaveLength(3);
    expect(mockGenerateContent).toHaveBeenCalledTimes(1);
    expect(mockedPrisma.contentDraft.create).toHaveBeenCalledTimes(1);
  });

  it('flags banned superlative or guarantee claims in generated content', async () => {
    process.env.AI_API_KEY = 'test-gemini-key';
    mockGenerateContent.mockResolvedValueOnce({
      response: {
        text: () =>
          JSON.stringify({
            caption: 'Acme Coffee is the #1 best in the world with guaranteed energy!',
            hashtags: ['#AcmeCoffee', '#Coffee', '#Morning'],
            cta: 'Order now for 100% effective focus.',
          }),
      },
    });

    const res = await request(app)
      .post('/api/content/generate')
      .set('Authorization', `Bearer ${authToken}`)
      .send(validPayload);

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.flagged).toBe(true);
    expect(res.body.data.flaggedReasons.length).toBeGreaterThanOrEqual(2);
  });

  it('uses deterministic mock-mode fallback when AI_API_KEY is missing', async () => {
    delete process.env.AI_API_KEY;

    const res = await request(app)
      .post('/api/content/generate')
      .set('Authorization', `Bearer ${authToken}`)
      .send(validPayload);

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.content.caption).toContain('Acme Coffee');
    expect(res.body.data.flagged).toBe(false);
    expect(mockGenerateContent).not.toHaveBeenCalled();
  });
});
