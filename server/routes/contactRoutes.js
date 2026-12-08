import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import {
  listContacts,
  createContact,
  getContact,
  updateContact,
  deleteContact,
} from '../controllers/contactController.js';

const router = Router();

router.use(protect);

router.route('/')
  .get(listContacts)
  .post(createContact);

router.route('/:id')
  .get(getContact)
  .put(updateContact)
  .delete(deleteContact);

export default router;
