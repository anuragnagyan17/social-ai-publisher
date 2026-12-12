import { PostStatus } from '@prisma/client';
import { prisma } from '../prisma/client';
import { AppError } from '../middleware/error.middleware';
import { EditDraftInput } from '../validators/content.validator';

const formatEditedContent = (input: EditDraftInput, fallback: string): string => {
  const parts: string[] = [];
  if (input.caption) parts.push(input.caption);
  if (input.cta) parts.push(input.cta);
  if (input.hashtags && input.hashtags.length > 0) {
    parts.push(input.hashtags.join(' '));
  }
  return parts.length > 0 ? parts.join('\n\n') : fallback;
};

export const approveDraft = async (
  draftId: string,
  actorUserId: string,
  comment?: string,
) => {
  const draft = await prisma.contentDraft.findUnique({ where: { id: draftId } });
  if (!draft) {
    throw new AppError('Content draft not found', 404);
  }

  const updated = await prisma.contentDraft.update({
    where: { id: draftId },
    data: { status: PostStatus.APPROVED },
  });

  const history = await prisma.approvalHistory.create({
    data: {
      contentDraftId: draftId,
      reviewerId: actorUserId,
      action: 'APPROVE',
      status: PostStatus.APPROVED,
      previousContent: draft.caption,
      newContent: updated.caption,
      comment,
    },
  });

  return { draft: updated, history };
};

export const rejectDraft = async (
  draftId: string,
  actorUserId: string,
  comment?: string,
) => {
  const draft = await prisma.contentDraft.findUnique({ where: { id: draftId } });
  if (!draft) {
    throw new AppError('Content draft not found', 404);
  }

  const updated = await prisma.contentDraft.update({
    where: { id: draftId },
    data: { status: PostStatus.REJECTED },
  });

  const history = await prisma.approvalHistory.create({
    data: {
      contentDraftId: draftId,
      reviewerId: actorUserId,
      action: 'REJECT',
      status: PostStatus.REJECTED,
      previousContent: draft.caption,
      newContent: updated.caption,
      comment,
    },
  });

  return { draft: updated, history };
};

export const editDraft = async (
  draftId: string,
  actorUserId: string,
  input: EditDraftInput,
) => {
  const draft = await prisma.contentDraft.findUnique({ where: { id: draftId } });
  if (!draft) {
    throw new AppError('Content draft not found', 404);
  }

  const newCaption = formatEditedContent(input, draft.caption);

  const updated = await prisma.contentDraft.update({
    where: { id: draftId },
    data: {
      caption: newCaption,
      status: PostStatus.PENDING_APPROVAL,
    },
  });

  const history = await prisma.approvalHistory.create({
    data: {
      contentDraftId: draftId,
      reviewerId: actorUserId,
      action: 'EDIT',
      status: PostStatus.PENDING_APPROVAL,
      previousContent: draft.caption,
      newContent: newCaption,
      comment: input.comment,
    },
  });

  return { draft: updated, history };
};

export const getDraftHistory = async (draftId: string) => {
  const draft = await prisma.contentDraft.findUnique({ where: { id: draftId } });
  if (!draft) {
    throw new AppError('Content draft not found', 404);
  }

  return prisma.approvalHistory.findMany({
    where: { contentDraftId: draftId },
    orderBy: { createdAt: 'asc' },
  });
};
