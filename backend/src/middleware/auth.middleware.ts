import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { AppError } from './error.middleware';

export interface AuthPayload {
  userId: string;
  email: string;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthPayload;
}

export const authenticate = (
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction,
) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new AppError('Authorization token required', 401));
  }

  const token = authHeader.slice(7);
  const secret = process.env.JWT_SECRET || 'dev-jwt-secret';

  try {
    const decoded = jwt.verify(token, secret) as AuthPayload;
    req.user = { userId: decoded.userId, email: decoded.email };
    return next();
  } catch {
    return next(new AppError('Invalid or expired token', 401));
  }
};
