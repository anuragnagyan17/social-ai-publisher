import { Router } from 'express';
import {
  approveContent,
  editContent,
  generateContent,
  getContentHistory,
  regenerateContent,
  rejectContent,
} from '../controllers/content.controller';
import { authenticate } from '../middleware/auth.middleware';
import { validateBody } from '../validators/auth.validator';
import {
  approveRejectSchema,
  editDraftSchema,
  generateContentSchema,
  regenerateContentSchema,
} from '../validators/content.validator';

const router = Router();

router.use(authenticate);

router.post('/generate', validateBody(generateContentSchema), generateContent);
router.post('/regenerate', validateBody(regenerateContentSchema), regenerateContent);
router.patch('/:id/approve', validateBody(approveRejectSchema), approveContent);
router.patch('/:id/reject', validateBody(approveRejectSchema), rejectContent);
router.patch('/:id/edit', validateBody(editDraftSchema), editContent);
router.get('/:id/history', getContentHistory);

export default router;
