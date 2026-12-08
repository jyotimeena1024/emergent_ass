import Contact from '../models/Contact.js';
import Deal from '../models/Deal.js';
import Note from '../models/Note.js';
import { draftFollowUpEmail, summarizeContactNotes } from '../services/geminiService.js';

const ALLOWED_TONES = ['professional', 'friendly', 'concise'];

export async function summarizeNotes(req, res, next) {
  try {
    const contact = await Contact.findOne({ _id: req.params.contactId, userId: req.user._id });
    if (!contact) {
      return res.status(404).json({ error: 'Contact not found.' });
    }

    const notes = await Note.find({ contactId: contact._id, userId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(20);

    if (notes.length === 0) {
      return res.status(400).json({ error: 'Add at least one note before summarizing.' });
    }

    const summary = await summarizeContactNotes({ contact, notes });
    return res.status(200).json({ summary });
  } catch (err) {
    return next(err);
  }
}

export async function draftEmail(req, res, next) {
  try {
    const contact = await Contact.findOne({ _id: req.params.contactId, userId: req.user._id });
    if (!contact) {
      return res.status(404).json({ error: 'Contact not found.' });
    }

    const rawTone = typeof req.body?.tone === 'string' ? req.body.tone.trim().toLowerCase() : 'professional';
    const tone = ALLOWED_TONES.includes(rawTone) ? rawTone : 'professional';
    const goal = typeof req.body?.goal === 'string' ? req.body.goal.trim().slice(0, 300) : '';

    const [notes, deals] = await Promise.all([
      Note.find({ contactId: contact._id, userId: req.user._id }).sort({ createdAt: -1 }).limit(10),
      Deal.find({ contactId: contact._id, userId: req.user._id }).sort({ updatedAt: -1 }).limit(10),
    ]);

    const draft = await draftFollowUpEmail({ contact, notes, deals, goal, tone });
    return res.status(200).json(draft);
  } catch (err) {
    return next(err);
  }
}
