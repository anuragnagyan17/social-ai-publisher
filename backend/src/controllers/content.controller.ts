import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { generateAndSaveDraft } from '../services/content.service';
import {
  approveDraft,
  editDraft,
  getDraftHistory,
  rejectDraft,
} from '../services/approval.service';

export const generateContent = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const result = await generateAndSaveDraft(req.user!.userId, req.body);
    return res.status(201).json({
      success: true,
      data: result,
    });
  } catch (err) {
    return next(err);
  }
};

export const regenerateContent = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { previousOutput, ...input } = req.body;
    const result = await generateAndSaveDraft(req.user!.userId, input, previousOutput);
    return res.status(201).json({
      success: true,
      data: result,
    });
  } catch (err) {
    return next(err);
  }
};

export const approveContent = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const id = req.params.id as string;
    const result = await approveDraft(id, req.user!.userId, req.body?.comment);
    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
};

export const rejectContent = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const id = req.params.id as string;
    const result = await rejectDraft(id, req.user!.userId, req.body?.comment);
    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
};

export const editContent = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const id = req.params.id as string;
    const result = await editDraft(id, req.user!.userId, req.body);
    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
};

export const getContentHistory = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const id = req.params.id as string;
    const history = await getDraftHistory(id);
    return res.status(200).json({ success: true, data: history });
  } catch (err) {
    return next(err);
  }
};
