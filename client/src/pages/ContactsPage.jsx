import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  createContact,
  deleteContact,
  fetchContacts,
  updateContact,
} from '../api/contacts.js';
import { fetchDeals } from '../api/deals.js';
import { fetchReminders } from '../api/reminders.js';
import { Alert, Spinner } from '../components/Feedback.jsx';
import ContactFormModal from '../components/ContactFormModal.jsx';

const AVATAR_COLORS = [
  'bg-indigo-100 text-indigo-700',
  'bg-violet-100 text-violet-700',
  'bg-sky-100 text-sky-700',
  'bg-emerald-100 text-emerald-700',
  'bg-amber-100 text-amber-700',
  'bg-rose-100 text-rose-700',
];

function getAvatarStyle(name = '') {
  const code = name.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  return AVATAR_COLORS[code % AVATAR_COLORS.length];
}

function getInitials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('') || '?';
}

export default function ContactsPage() {
  const [contacts, setContacts] = useState([]);
  const [overdueCount, setOverdueCount] = useState(0);
  const [pipelineValue, setPipelineValue] = useState(0);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingContact, setEditingContact] = useState(null);

  async function loadContacts(query = search) {
    setLoading(true);
    setError('');
    try {
      const [contactsRes, remindersRes, dealsRes] = await Promise.all([
        fetchContacts(query),
        fetchReminders({ filter: 'overdue' }),
        fetchDeals(),
      ]);
      setContacts(contactsRes.contacts);
      setOverdueCount(remindersRes.overdueCount || 0);
      const activeTotal = (dealsRes.deals || [])
        .filter((d) => d.stage !== 'Lost')
        .reduce((sum, d) => sum + (Number(d.value) || 0), 0);
      setPipelineValue(activeTotal);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      loadContacts(search);
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);

  async function handleSave(payload) {
    if (editingContact) {
      const data = await updateContact(editingContact._id, payload);
      setContacts((prev) => prev.map((c) => (c._id === editingContact._id ? data.contact : c)));
    } else {
      const data = await createContact(payload);
      setContacts((prev) => [data.contact, ...prev]);
    }
    setModalOpen(false);
    setEditingContact(null);
  }

  async function handleDelete(contact) {
    if (!window.confirm(`Delete ${contact.name}?`)) return;
    setError('');
    try {
      await deleteContact(contact._id);
      setContacts((prev) => prev.filter((c) => c._id !== contact._id));
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Contacts</h1>
          <p className="text-sm text-slate-600">
            Manage leads, companies, call notes, and AI-assisted follow-ups.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingContact(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:from-indigo-700 hover:to-violet-700 transition cursor-pointer"
        >
          + New Contact
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200/90 border-l-4 border-l-indigo-500 rounded-2xl p-4 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            {search.trim() ? 'Matching Contacts' : 'Total Contacts'}
          </p>
          <p className="mt-1 text-2xl font-bold text-slate-900">{contacts.length}</p>
        </div>
        <Link
          to="/pipeline"
          className="bg-white border border-slate-200/90 border-l-4 border-l-emerald-500 rounded-2xl p-4 shadow-xs hover:border-emerald-300 transition block"
        >
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Active Pipeline
          </p>
          <p className="mt-1 text-2xl font-bold text-emerald-700">
            ${pipelineValue.toLocaleString()}
          </p>
        </Link>
        <Link
          to="/reminders"
          className={`border border-l-4 rounded-2xl p-4 shadow-xs transition block ${
            overdueCount > 0
              ? 'bg-rose-50/80 border-rose-200 border-l-rose-500 hover:border-rose-300'
              : 'bg-white border-slate-200/90 border-l-amber-500 hover:border-indigo-300'
          }`}
        >
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Overdue Follow-ups
          </p>
          <p className={`mt-1 text-2xl font-bold ${overdueCount > 0 ? 'text-rose-700' : 'text-slate-900'}`}>
            {overdueCount}
          </p>
        </Link>
      </div>

      <div className="flex items-center gap-3">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search contacts by name, email, company, or job title..."
          className="w-full sm:max-w-md rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm shadow-2xs focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 transition"
        />
      </div>

      <Alert message={error} onClose={() => setError('')} />

      {overdueCount > 0 && (
        <div className="bg-rose-50 border border-rose-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-sm text-rose-800">
          <span>
            You have <strong>{overdueCount}</strong> overdue follow-up reminder{overdueCount === 1 ? '' : 's'}.
          </span>
          <Link to="/reminders" className="font-semibold underline hover:text-rose-900">
            Review overdue →
          </Link>
        </div>
      )}

      {loading ? (
        <Spinner label="Loading contacts..." />
      ) : contacts.length === 0 ? (
        <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-12 text-center space-y-3 shadow-xs">
          <div className="mx-auto h-12 w-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center text-xl font-bold">
            +
          </div>
          <p className="text-slate-900 font-semibold text-base">
            {search.trim() ? 'No contacts match your search' : 'Your CRM workspace is ready'}
          </p>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            {search.trim()
              ? 'Try a different keyword or clear your search filter.'
              : 'Add your first contact to track deals, log call notes, set reminders, and generate Gemini AI summaries.'}
          </p>
          {!search.trim() && (
            <button
              type="button"
              onClick={() => {
                setEditingContact(null);
                setModalOpen(true);
              }}
              className="mt-2 inline-flex items-center justify-center rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 cursor-pointer"
            >
              + Add Your First Contact
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {contacts.map((contact) => (
            <div
              key={contact._id}
              className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs flex flex-col justify-between gap-4 hover:shadow-md hover:border-indigo-200 transition"
            >
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <span
                    className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-bold ${getAvatarStyle(contact.name)}`}
                  >
                    {getInitials(contact.name)}
                  </span>
                  <div className="min-w-0">
                    <Link
                      to={`/contacts/${contact._id}`}
                      className="text-base font-semibold text-slate-900 hover:text-indigo-600 block truncate"
                    >
                      {contact.name}
                    </Link>
                    {(contact.jobTitle || contact.company) && (
                      <p className="text-xs text-slate-500 truncate">
                        {[contact.jobTitle, contact.company].filter(Boolean).join(' · ')}
                      </p>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5 text-xs text-slate-600">
                  {contact.email && (
                    <p className="truncate bg-slate-50 rounded-lg px-2.5 py-1 border border-slate-100">
                      ✉ {contact.email}
                    </p>
                  )}
                  {contact.phone && (
                    <p className="bg-slate-50 rounded-lg px-2.5 py-1 border border-slate-100">
                      ☎ {contact.phone}
                    </p>
                  )}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <Link
                  to={`/contacts/${contact._id}`}
                  className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                >
                  Open workspace →
                </Link>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingContact(contact);
                      setModalOpen(true);
                    }}
                    className="text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(contact)}
                    className="text-xs font-medium text-rose-600 hover:text-rose-700 cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <ContactFormModal
          initialContact={editingContact}
          onSave={handleSave}
          onClose={() => {
            setModalOpen(false);
            setEditingContact(null);
          }}
        />
      )}
    </div>
  );
}
