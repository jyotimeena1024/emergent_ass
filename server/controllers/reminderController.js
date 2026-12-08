import Contact from '../models/Contact.js';
import Reminder from '../models/Reminder.js';

export async function listReminders(req, res, next) {
  try {
    const now = new Date();
    const filter = req.query.filter || 'all';
    const query = { userId: req.user._id };

    if (req.query.contactId) {
      query.contactId = req.query.contactId;
    }

    if (filter === 'overdue') {
      query.completed = false;
      query.dueDate = { $lt: now };
    } else if (filter === 'upcoming') {
      query.completed = false;
      query.dueDate = { $gte: now };
    } else if (filter === 'completed') {
      query.completed = true;
    }

    const [reminders, overdueCount] = await Promise.all([
      Reminder.find(query)
        .populate('contactId', 'name company email')
        .sort({ completed: 1, dueDate: 1 }),
      Reminder.countDocuments({
        userId: req.user._id,
        completed: false,
        dueDate: { $lt: now },
      }),
    ]);

    return res.status(200).json({ reminders, overdueCount });
  } catch (err) {
    return next(err);
  }
}

export async function createReminder(req, res, next) {
  try {
    const { contactId, title, dueDate } = req.body || {};
    if (!contactId || !title || !dueDate) {
      return res.status(400).json({ error: 'Contact, reminder title, and due date are required.' });
    }

    const parsedDate = new Date(dueDate);
    if (Number.isNaN(parsedDate.getTime())) {
      return res.status(400).json({ error: 'Please provide a valid due date.' });
    }

    const contact = await Contact.findOne({ _id: contactId, userId: req.user._id });
    if (!contact) {
      return res.status(404).json({ error: 'Contact not found.' });
    }

    const reminder = await Reminder.create({
      userId: req.user._id,
      contactId: contact._id,
      title: String(title).trim(),
      dueDate: parsedDate,
    });

    await reminder.populate('contactId', 'name company email');
    return res.status(201).json({ reminder });
  } catch (err) {
    return next(err);
  }
}

export async function updateReminder(req, res, next) {
  try {
    const { title, dueDate, completed } = req.body || {};
    const updates = {};

    if (title !== undefined) updates.title = String(title).trim();
    if (completed !== undefined) updates.completed = Boolean(completed);
    if (dueDate !== undefined) {
      const parsedDate = new Date(dueDate);
      if (Number.isNaN(parsedDate.getTime())) {
        return res.status(400).json({ error: 'Please provide a valid due date.' });
      }
      updates.dueDate = parsedDate;
    }

    const reminder = await Reminder.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      updates,
      { returnDocument: 'after', runValidators: true }
    ).populate('contactId', 'name company email');

    if (!reminder) {
      return res.status(404).json({ error: 'Reminder not found.' });
    }

    return res.status(200).json({ reminder });
  } catch (err) {
    return next(err);
  }
}

export async function deleteReminder(req, res, next) {
  try {
    const reminder = await Reminder.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!reminder) {
      return res.status(404).json({ error: 'Reminder not found.' });
    }
    return res.status(200).json({ message: 'Reminder deleted.' });
  } catch (err) {
    return next(err);
  }
}
