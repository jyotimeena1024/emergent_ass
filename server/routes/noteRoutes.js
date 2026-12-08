import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import { deleteNote } from '../controllers/noteController.js';

const router = Router();

router.use(protect);
router.delete('/:id', deleteNote);

export default router;
