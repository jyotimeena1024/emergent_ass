import Contact from '../models/Contact.js';
import Deal from '../models/Deal.js';
import Note from '../models/Note.js';
import Reminder from '../models/Reminder.js';

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function pickContactFields(body = {}) {
  const fields = {};
  for (const key of ['name', 'email', 'phone', 'company', 'jobTitle']) {
    if (body[key] !== undefined) {
      fields[key] = typeof body[key] === 'string' ? body[key].trim() : body[key];
    }
  }
  return fields;
}

export async function listContacts(req, res, next) {
  try {
    const query = { userId: req.user._id };
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';

    if (q) {
      const regex = new RegExp(escapeRegex(q), 'i');
      query.$or = [
        { name: regex },
        { email: regex },
        { company: regex },
        { jobTitle: regex },
      ];
    }

    const contacts = await Contact.find(query).sort({ updatedAt: -1 });
    return res.status(200).json({ contacts });
  } catch (err) {
    return next(err);
  }
}

export async function createContact(req, res, next) {
  try {
    const data = pickContactFields(req.body);
    if (!data.name) {
      return res.status(400).json({ error: 'Contact name is required.' });
    }

    const contact = await Contact.create({
      ...data,
      userId: req.user._id,
    });
    return res.status(201).json({ contact });
  } catch (err) {
    return next(err);
  }
}

export async function getContact(req, res, next) {
  try {
    const contact = await Contact.findOne({ _id: req.params.id, userId: req.user._id });
    if (!contact) {
      return res.status(404).json({ error: 'Contact not found.' });
    }
    return res.status(200).json({ contact });
  } catch (err) {
    return next(err);
  }
}

export async function updateContact(req, res, next) {
  try {
    const updates = pickContactFields(req.body);
    const contact = await Contact.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      updates,
      { returnDocument: 'after', runValidators: true }
    );
    if (!contact) {
      return res.status(404).json({ error: 'Contact not found.' });
    }
    return res.status(200).json({ contact });
  } catch (err) {
    return next(err);
  }
}

export async function deleteContact(req, res, next) {
  try {
    const contact = await Contact.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!contact) {
      return res.status(404).json({ error: 'Contact not found.' });
    }
    await Promise.all([
      Deal.deleteMany({ contactId: contact._id, userId: req.user._id }),
      Note.deleteMany({ contactId: contact._id, userId: req.user._id }),
      Reminder.deleteMany({ contactId: contact._id, userId: req.user._id }),
    ]);
    return res.status(200).json({ message: 'Contact deleted.' });
  } catch (err) {
    return next(err);
  }
}
