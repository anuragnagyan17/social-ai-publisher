import request from 'supertest';
import bcrypt from 'bcryptjs';
import app from '../src/app';
import { prisma } from '../src/prisma/client';

jest.mock('../src/prisma/client', () => ({
  prisma: {
    user: {
      findUnique: jest.fn(),
      create: jest.fn(),
    },
  },
}));

const mockedPrisma = prisma as unknown as {
  user: {
    findUnique: jest.Mock;
    create: jest.Mock;
  };
};

describe('Auth API (/api/auth)', () => {
  beforeEach(() => {
    process.env.JWT_SECRET = 'test-jwt-secret';
    jest.clearAllMocks();
  });

  describe('POST /api/auth/register', () => {
    it('registers a new user and returns a JWT token', async () => {
      mockedPrisma.user.findUnique.mockResolvedValueOnce(null);
      mockedPrisma.user.create.mockResolvedValueOnce({
        id: 'user-1',
        email: 'newuser@socialai.test',
        name: 'New User',
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
      });

      const res = await request(app).post('/api/auth/register').send({
        email: 'newuser@socialai.test',
        password: 'Password123!',
        name: 'New User',
      });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.email).toBe('newuser@socialai.test');
      expect(typeof res.body.data.token).toBe('string');
    });

    it('returns 400 validation error for invalid email or short password', async () => {
      const res = await request(app).post('/api/auth/register').send({
        email: 'not-an-email',
        password: '123',
      });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error).toBe('Validation failed');
      expect(Array.isArray(res.body.details)).toBe(true);
      expect(res.body.details.length).toBeGreaterThanOrEqual(2);
    });

    it('returns 409 when registering with a duplicate email', async () => {
      mockedPrisma.user.findUnique.mockResolvedValueOnce({
        id: 'existing-1',
        email: 'demo@socialai.test',
      });

      const res = await request(app).post('/api/auth/register').send({
        email: 'demo@socialai.test',
        password: 'Password123!',
        name: 'Duplicate User',
        businessName: 'Acme Corp',
      });

      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
      expect(res.body.error).toBe('Email already registered');
    });
  });

  describe('POST /api/auth/login', () => {
    it('logs in an existing user and returns a JWT token', async () => {
      const passwordHash = await bcrypt.hash('Demo@1234', 10);
      mockedPrisma.user.findUnique.mockResolvedValueOnce({
        id: 'demo-1',
        email: 'demo@socialai.test',
        passwordHash,
        name: 'Demo User',
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
      });

      const res = await request(app).post('/api/auth/login').send({
        email: 'demo@socialai.test',
        password: 'Demo@1234',
      });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.email).toBe('demo@socialai.test');
      expect(typeof res.body.data.token).toBe('string');
    });

    it('returns 400 validation error when password is missing', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'demo@socialai.test',
      });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error).toBe('Validation failed');
      expect(Array.isArray(res.body.details)).toBe(true);
    });
  });

  describe('Protected routes (GET /api/auth/me)', () => {
    it('returns 401 when Authorization header is missing', async () => {
      const res = await request(app).get('/api/auth/me');

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
      expect(res.body.error).toBe('Authorization token required');
    });

    it('returns 401 when Bearer token is invalid', async () => {
      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer invalid-token');

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
      expect(res.body.error).toBe('Invalid or expired token');
    });
  });
});
