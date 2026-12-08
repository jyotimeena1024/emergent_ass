import Contact from '../models/Contact.js';
import Deal, { DEAL_STAGES } from '../models/Deal.js';

export async function listDeals(req, res, next) {
  try {
    const query = { userId: req.user._id };
    if (req.query.contactId) {
      query.contactId = req.query.contactId;
    }

    const deals = await Deal.find(query)
      .populate('contactId', 'name company email')
      .sort({ updatedAt: -1 });

    return res.status(200).json({ deals, stages: DEAL_STAGES });
  } catch (err) {
    return next(err);
  }
}

export async function createDeal(req, res, next) {
  try {
    const { contactId, title, value, stage } = req.body || {};
    if (!contactId || !title) {
      return res.status(400).json({ error: 'Contact and deal title are required.' });
    }

    const contact = await Contact.findOne({ _id: contactId, userId: req.user._id });
    if (!contact) {
      return res.status(404).json({ error: 'Contact not found.' });
    }

    const numericValue = value === undefined || value === '' ? 0 : Number(value);
    if (Number.isNaN(numericValue) || numericValue < 0) {
      return res.status(400).json({ error: 'Deal value must be a non-negative number.' });
    }

    const deal = await Deal.create({
      userId: req.user._id,
      contactId: contact._id,
      title: String(title).trim(),
      value: numericValue,
      ...(stage ? { stage } : {}),
    });

    await deal.populate('contactId', 'name company email');
    return res.status(201).json({ deal });
  } catch (err) {
    return next(err);
  }
}

export async function updateDeal(req, res, next) {
  try {
    const { title, value, stage, contactId } = req.body || {};
    const updates = {};

    if (title !== undefined) updates.title = String(title).trim();
    if (stage !== undefined) updates.stage = stage;
    if (value !== undefined) {
      const numericValue = value === '' ? 0 : Number(value);
      if (Number.isNaN(numericValue) || numericValue < 0) {
        return res.status(400).json({ error: 'Deal value must be a non-negative number.' });
      }
      updates.value = numericValue;
    }
    if (contactId !== undefined) {
      const contact = await Contact.findOne({ _id: contactId, userId: req.user._id });
      if (!contact) {
        return res.status(404).json({ error: 'Contact not found.' });
      }
      updates.contactId = contact._id;
    }

    const deal = await Deal.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      updates,
      { returnDocument: 'after', runValidators: true }
    ).populate('contactId', 'name company email');

    if (!deal) {
      return res.status(404).json({ error: 'Deal not found.' });
    }

    return res.status(200).json({ deal });
  } catch (err) {
    return next(err);
  }
}

export async function deleteDeal(req, res, next) {
  try {
    const deal = await Deal.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!deal) {
      return res.status(404).json({ error: 'Deal not found.' });
    }
    return res.status(200).json({ message: 'Deal deleted.' });
  } catch (err) {
    return next(err);
  }
}
