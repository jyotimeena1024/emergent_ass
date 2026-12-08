import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { deleteContact, fetchContact, updateContact } from '../api/contacts.js';
import { createDeal, fetchDeals, updateDeal, DEAL_STAGES } from '../api/deals.js';
import { createContactNote, deleteNote, fetchContactNotes } from '../api/notes.js';
import {
  createReminder,
  deleteReminder,
  fetchReminders,
  updateReminder,
} from '../api/reminders.js';
import ContactFormModal from '../components/ContactFormModal.jsx';
import DealFormModal from '../components/DealFormModal.jsx';
import { Alert, Spinner } from '../components/Feedback.jsx';

export default function ContactDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [contact, setContact] = useState(null);
  const [notes, setNotes] = useState([]);
  const [deals, setDeals] = useState([]);
  const [reminders, setReminders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(false);

  const [noteText, setNoteText] = useState('');
  const [addingNote, setAddingNote] = useState(false);
  const [noteError, setNoteError] = useState('');

  const [remTitle, setRemTitle] = useState('');
  const [remDueDate, setRemDueDate] = useState('');
  const [addingRem, setAddingRem] = useState(false);

  const [dealModalOpen, setDealModalOpen] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    Promise.all([
      fetchContact(id),
      fetchContactNotes(id),
      fetchDeals(id),
      fetchReminders({ filter: 'all', contactId: id }),
    ])
      .then(([contactRes, notesRes, dealsRes, remRes]) => {
        if (!active) return;
        setContact(contactRes.contact);
        setNotes(notesRes.notes);
        setDeals(dealsRes.deals);
        setReminders(remRes.reminders);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  async function handleSaveContact(payload) {
    const data = await updateContact(id, payload);
    setContact(data.contact);
    setEditing(false);
  }

  async function handleDeleteContact() {
    if (!contact || !window.confirm(`Delete ${contact.name} and all related records?`)) return;
    try {
      await deleteContact(id);
      navigate('/contacts', { replace: true });
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleAddNote(e) {
    e.preventDefault();
    setNoteError('');
    const trimmed = noteText.trim();
    if (!trimmed) {
      setNoteError('Please write a note before saving.');
      return;
    }

    setAddingNote(true);
    try {
      const res = await createContactNote(id, trimmed);
      setNotes((prev) => [res.note, ...prev]);
      setNoteText('');
    } catch (err) {
      setNoteError(err.message);
    } finally {
      setAddingNote(false);
    }
  }

  async function handleDeleteNote(noteId) {
    setNoteError('');
    try {
      await deleteNote(noteId);
      setNotes((prev) => prev.filter((n) => n._id !== noteId));
    } catch (err) {
      setNoteError(err.message);
    }
  }

  async function handleCreateDeal(payload) {
    const res = await createDeal(payload);
    setDeals((prev) => [res.deal, ...prev]);
    setDealModalOpen(false);
  }

  async function handleDealStageChange(dealId, stage) {
    try {
      const res = await updateDeal(dealId, { stage });
      setDeals((prev) => prev.map((d) => (d._id === dealId ? res.deal : d)));
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleAddReminder(e) {
    e.preventDefault();
    setError('');
    if (remTitle.trim().length < 2 || !remDueDate) {
      setError('Reminder title and due date are required.');
      return;
    }
    setAddingRem(true);
    try {
      const res = await createReminder({
        contactId: id,
        title: remTitle.trim(),
        dueDate: new Date(remDueDate).toISOString(),
      });
      setReminders((prev) => [res.reminder, ...prev]);
      setRemTitle('');
      setRemDueDate('');
    } catch (err) {
      setError(err.message);
    } finally {
      setAddingRem(false);
    }
  }

  async function handleToggleReminder(rem) {
    try {
      const res = await updateReminder(rem._id, { completed: !rem.completed });
      setReminders((prev) => prev.map((r) => (r._id === rem._id ? res.reminder : r)));
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDeleteReminder(remId) {
    try {
      await deleteReminder(remId);
      setReminders((prev) => prev.filter((r) => r._id !== remId));
    } catch (err) {
      setError(err.message);
    }
  }

  if (loading) return <Spinner label="Loading contact workspace..." />;

  if (error && !contact) {
    return (
      <div className="space-y-4">
        <Alert message={error} />
        <Link to="/contacts" className="text-sm font-medium text-indigo-600 hover:underline">
          ← Back to Contacts
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <Link to="/contacts" className="text-sm font-medium text-indigo-600 hover:underline">
          ← Back to Contacts
        </Link>
      </div>

      <Alert message={error} onClose={() => setError('')} />

      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{contact.name}</h1>
          {(contact.jobTitle || contact.company) && (
            <p className="mt-1 text-sm text-slate-600">
              {[contact.jobTitle, contact.company].filter(Boolean).join(' at ')}
            </p>
          )}
          <div className="mt-3 flex flex-wrap gap-4 text-sm text-slate-600">
            {contact.email && <span>✉ {contact.email}</span>}
            {contact.phone && <span>☎ {contact.phone}</span>}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="px-3.5 py-2 rounded-lg border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Edit
          </button>
          <button
            type="button"
            onClick={handleDeleteContact}
            className="px-3.5 py-2 rounded-lg border border-rose-200 text-sm font-medium text-rose-600 hover:bg-rose-50 cursor-pointer"
          >
            Delete
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
          <h2 className="text-lg font-bold text-slate-900">Notes</h2>

          <form onSubmit={handleAddNote} className="space-y-3" noValidate>
            <Alert message={noteError} onClose={() => setNoteError('')} />
            <textarea
              rows={3}
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="Log a call summary, meeting takeaway, or next step..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={addingNote}
                className="px-4 py-2 rounded-lg bg-indigo-600 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
              >
                {addingNote ? 'Saving...' : 'Add Note'}
              </button>
            </div>
          </form>

          {notes.length === 0 ? (
            <p className="text-sm text-slate-500 py-4 text-center border border-dashed border-slate-200 rounded-lg">
              No notes recorded for {contact.name} yet.
            </p>
          ) : (
            <ul className="space-y-3">
              {notes.map((note) => (
                <li key={note._id} className="border border-slate-200 rounded-xl p-4 bg-slate-50/60">
                  <p className="text-sm text-slate-800 whitespace-pre-wrap">{note.content}</p>
                  <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
                    <span>{new Date(note.createdAt).toLocaleString()}</span>
                    <button
                      type="button"
                      onClick={() => handleDeleteNote(note._id)}
                      className="text-rose-600 hover:text-rose-700 font-medium cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">Deals</h2>
              <button
                type="button"
                onClick={() => setDealModalOpen(true)}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer"
              >
                + Add Deal
              </button>
            </div>

            {deals.length === 0 ? (
              <p className="text-sm text-slate-500 py-4 text-center border border-dashed border-slate-200 rounded-lg">
                No deals linked yet.
              </p>
            ) : (
              <ul className="space-y-3">
                {deals.map((deal) => (
                  <li key={deal._id} className="border border-slate-200 rounded-xl p-3 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-900">{deal.title}</span>
                      <span className="text-xs font-semibold text-emerald-700">
                        ${Number(deal.value || 0).toLocaleString()}
                      </span>
                    </div>
                    <select
                      aria-label={`Stage for ${deal.title}`}
                      value={deal.stage}
                      onChange={(e) => handleDealStageChange(deal._id, e.target.value)}
                      className="w-full text-xs rounded border border-slate-200 bg-slate-50 px-2 py-1 text-slate-700"
                    >
                      {DEAL_STAGES.map((stage) => (
                        <option key={stage} value={stage}>
                          {stage}
                        </option>
                      ))}
                    </select>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
            <h2 className="text-lg font-bold text-slate-900">Follow-up Reminders</h2>
            <form onSubmit={handleAddReminder} className="space-y-2" noValidate>
              <input
                type="text"
                value={remTitle}
                onChange={(e) => setRemTitle(e.target.value)}
                placeholder="Reminder title..."
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
              <input
                type="datetime-local"
                value={remDueDate}
                onChange={(e) => setRemDueDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
              <button
                type="submit"
                disabled={addingRem}
                className="w-full px-3 py-1.5 rounded-lg bg-slate-900 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
              >
                {addingRem ? 'Adding...' : '+ Schedule Reminder'}
              </button>
            </form>

            {reminders.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-2">No reminders for this contact.</p>
            ) : (
              <ul className="space-y-2">
                {reminders.map((rem) => {
                  const overdue = !rem.completed && new Date(rem.dueDate) < new Date();
                  return (
                    <li
                      key={rem._id}
                      className={`border rounded-lg p-2.5 text-xs flex items-start justify-between gap-2 ${
                        overdue ? 'border-rose-300 bg-rose-50/40' : 'border-slate-200'
                      }`}
                    >
                      <label className="flex items-start gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={rem.completed}
                          onChange={() => handleToggleReminder(rem)}
                          className="mt-0.5"
                        />
                        <div>
                          <span className={rem.completed ? 'line-through text-slate-400' : 'font-medium text-slate-800'}>
                            {rem.title}
                          </span>
                          <p className="text-[11px] text-slate-500">
                            {new Date(rem.dueDate).toLocaleString()}
                            {overdue ? ' · Overdue' : ''}
                          </p>
                        </div>
                      </label>
                      <button
                        type="button"
                        onClick={() => handleDeleteReminder(rem._id)}
                        className="text-rose-600 hover:underline cursor-pointer"
                      >
                        Del
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>
      </div>

      {editing && (
        <ContactFormModal
          initialContact={contact}
          onSave={handleSaveContact}
          onClose={() => setEditing(false)}
        />
      )}

      {dealModalOpen && contact && (
        <DealFormModal
          contacts={[contact]}
          defaultContactId={contact._id}
          onSave={handleCreateDeal}
          onClose={() => setDealModalOpen(false)}
        />
      )}
    </div>
  );
}
