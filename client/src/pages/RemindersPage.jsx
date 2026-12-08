import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchContacts } from '../api/contacts.js';
import {
  createReminder,
  deleteReminder,
  fetchReminders,
  updateReminder,
} from '../api/reminders.js';
import { Alert, Spinner } from '../components/Feedback.jsx';

const FILTERS = [
  { key: 'overdue', label: 'Overdue' },
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'completed', label: 'Completed' },
  { key: 'all', label: 'All' },
];

export default function RemindersPage() {
  const [filter, setFilter] = useState('overdue');
  const [reminders, setReminders] = useState([]);
  const [overdueCount, setOverdueCount] = useState(0);
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [contactId, setContactId] = useState('');
  const [title, setTitle] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function loadData(activeFilter = filter) {
    setLoading(true);
    setError('');
    try {
      const [remRes, contactsRes] = await Promise.all([
        fetchReminders({ filter: activeFilter }),
        fetchContacts(),
      ]);
      setReminders(remRes.reminders);
      setOverdueCount(remRes.overdueCount);
      setContacts(contactsRes.contacts);
      if (!contactId && contactsRes.contacts.length > 0) {
        setContactId(contactsRes.contacts[0]._id);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData(filter);
  }, [filter]);

  async function handleCreate(e) {
    e.preventDefault();
    setError('');

    if (!contactId) {
      setError('Please select a contact.');
      return;
    }
    if (title.trim().length < 2) {
      setError('Reminder title must be at least 2 characters.');
      return;
    }
    if (!dueDate) {
      setError('Please choose a due date and time.');
      return;
    }

    setSubmitting(true);
    try {
      await createReminder({
        contactId,
        title: title.trim(),
        dueDate: new Date(dueDate).toISOString(),
      });
      setTitle('');
      setDueDate('');
      await loadData(filter);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggle(reminder) {
    setError('');
    try {
      await updateReminder(reminder._id, { completed: !reminder.completed });
      await loadData(filter);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(reminderId) {
    setError('');
    try {
      await deleteReminder(reminderId);
      await loadData(filter);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Follow-up Reminders</h1>
        <p className="text-sm text-slate-600">
          Stay on top of overdue follow-ups and upcoming client check-ins.
        </p>
      </div>

      <Alert message={error} onClose={() => setError('')} />

      <form
        onSubmit={handleCreate}
        className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs space-y-4"
        noValidate
      >
        <h2 className="text-sm font-bold text-slate-800">Schedule a follow-up</h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <select
            value={contactId}
            onChange={(e) => setContactId(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          >
            <option value="">Select contact...</option>
            {contacts.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}{c.company ? ` (${c.company})` : ''}
              </option>
            ))}
          </select>

          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Send revised proposal"
            className="md:col-span-2 rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />

          <input
            type="datetime-local"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting || contacts.length === 0}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-sm font-semibold text-white hover:from-indigo-700 hover:to-violet-700 disabled:opacity-50 cursor-pointer"
          >
            {submitting ? 'Adding...' : '+ Add Reminder'}
          </button>
        </div>
      </form>

      <div className="inline-flex flex-wrap items-center gap-1.5 bg-white border border-slate-200/90 rounded-xl p-1.5 shadow-2xs">
        {FILTERS.map((tab) => {
          const active = filter === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-sm font-medium cursor-pointer transition ${
                active
                  ? 'bg-indigo-600 text-white shadow-2xs'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <span>{tab.label}</span>
              {tab.key === 'overdue' && overdueCount > 0 && (
                <span
                  className={`inline-flex items-center justify-center h-5 min-w-5 px-1.5 rounded-full text-xs font-bold ${
                    active ? 'bg-white text-indigo-700' : 'bg-rose-100 text-rose-700'
                  }`}
                >
                  {overdueCount}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {loading ? (
        <Spinner label="Loading reminders..." />
      ) : reminders.length === 0 ? (
        <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-10 text-center">
          <p className="text-slate-800 font-semibold">No {filter === 'all' ? '' : filter} reminders</p>
          <p className="mt-1 text-sm text-slate-500">
            {filter === 'overdue'
              ? 'All caught up — nothing is overdue right now!'
              : 'Use the form above to schedule your next follow-up.'}
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {reminders.map((rem) => {
            const isOverdue = !rem.completed && new Date(rem.dueDate) < new Date();
            return (
              <li
                key={rem._id}
                className={`bg-white border rounded-2xl p-4 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  isOverdue ? 'border-rose-300 bg-rose-50/40' : 'border-slate-200/90'
                }`}
              >
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    checked={rem.completed}
                    onChange={() => handleToggle(rem)}
                    aria-label={`Mark ${rem.title} completed`}
                    className="mt-1 h-4 w-4 rounded border-slate-300 text-indigo-600 cursor-pointer"
                  />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`text-sm font-semibold ${
                          rem.completed ? 'line-through text-slate-400' : 'text-slate-900'
                        }`}
                      >
                        {rem.title}
                      </span>
                      {isOverdue && (
                        <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-xs font-semibold">
                          Overdue
                        </span>
                      )}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                      <span>Due: {new Date(rem.dueDate).toLocaleString()}</span>
                      {rem.contactId && (
                        <Link
                          to={`/contacts/${rem.contactId._id}`}
                          className="text-indigo-600 hover:underline font-medium"
                        >
                          {rem.contactId.name}
                        </Link>
                      )}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleDelete(rem._id)}
                  className="self-end sm:self-center text-xs font-medium text-rose-600 hover:text-rose-700 cursor-pointer"
                >
                  Delete
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
