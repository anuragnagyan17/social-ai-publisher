import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { getPostJobDetails, queueOrSchedulePost } from '../services/post.service';

export const createPost = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { contentDraftId, platform, scheduledAt } = req.body;
    const parsedDate = scheduledAt ? new Date(scheduledAt) : null;
    const result = await queueOrSchedulePost(contentDraftId, parsedDate, platform);

    return res.status(201).json({
      success: true,
      data: result,
    });
  } catch (err) {
    return next(err);
  }
};

export const getPostJob = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const id = req.params.id as string;
    const details = await getPostJobDetails(id);
    return res.status(200).json({
      success: true,
      data: details,
    });
  } catch (err) {
    return next(err);
  }
};
