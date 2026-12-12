import { Router } from 'express';
import { createPost, getPostJob } from '../controllers/post.controller';
import { authenticate } from '../middleware/auth.middleware';
import { validateBody } from '../validators/auth.validator';
import { createPostSchema } from '../validators/post.validator';

const router = Router();

router.use(authenticate);

router.post('/', validateBody(createPostSchema), createPost);
router.get('/:id/job', getPostJob);

export default router;
