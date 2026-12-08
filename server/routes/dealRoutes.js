import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import {
  listDeals,
  createDeal,
  updateDeal,
  deleteDeal,
} from '../controllers/dealController.js';

const router = Router();

router.use(protect);

router.route('/')
  .get(listDeals)
  .post(createDeal);

router.route('/:id')
  .patch(updateDeal)
  .delete(deleteDeal);

export default router;
