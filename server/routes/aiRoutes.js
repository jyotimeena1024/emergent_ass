import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import { draftEmail, summarizeNotes } from '../controllers/aiController.js';

const router = Router();

router.use(protect);

router.post('/contacts/:contactId/summarize-notes', summarizeNotes);
router.post('/contacts/:contactId/draft-email', draftEmail);

export default router;
