import Contact from '../models/Contact.js';
import Note from '../models/Note.js';

export async function listContactNotes(req, res, next) {
  try {
    const contact = await Contact.findOne({ _id: req.params.contactId, userId: req.user._id });
    if (!contact) {
      return res.status(404).json({ error: 'Contact not found.' });
    }

    const notes = await Note.find({
      contactId: contact._id,
      userId: req.user._id,
    }).sort({ createdAt: -1 });

    return res.status(200).json({ notes });
  } catch (err) {
    return next(err);
  }
}

export async function createContactNote(req, res, next) {
  try {
    const contact = await Contact.findOne({ _id: req.params.contactId, userId: req.user._id });
    if (!contact) {
      return res.status(404).json({ error: 'Contact not found.' });
    }

    const content = typeof req.body?.content === 'string' ? req.body.content.trim() : '';
    if (!content) {
      return res.status(400).json({ error: 'Note content is required.' });
    }

    const note = await Note.create({
      userId: req.user._id,
      contactId: contact._id,
      content,
    });

    return res.status(201).json({ note });
  } catch (err) {
    return next(err);
  }
}

export async function deleteNote(req, res, next) {
  try {
    const note = await Note.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!note) {
      return res.status(404).json({ error: 'Note not found.' });
    }
    return res.status(200).json({ message: 'Note deleted.' });
  } catch (err) {
    return next(err);
  }
}
