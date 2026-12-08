import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  createContact,
  deleteContact,
  fetchContacts,
  updateContact,
} from '../api/contacts.js';
import { fetchReminders } from '../api/reminders.js';
import { Alert, Spinner } from '../components/Feedback.jsx';
import ContactFormModal from '../components/ContactFormModal.jsx';

export default function ContactsPage() {
  const [contacts, setContacts] = useState([]);
  const [overdueCount, setOverdueCount] = useState(0);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingContact, setEditingContact] = useState(null);

  async function loadContacts(query = search) {
    setLoading(true);
    setError('');
    try {
      const [contactsRes, remindersRes] = await Promise.all([
        fetchContacts(query),
        fetchReminders({ filter: 'overdue' }),
      ]);
      setContacts(contactsRes.contacts);
      setOverdueCount(remindersRes.overdueCount || 0);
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
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Contacts</h1>
          <p className="text-sm text-slate-600">Manage leads, companies, notes, and follow-ups.</p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingContact(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center justify-center rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 cursor-pointer"
        >
          + New Contact
        </button>
      </div>

      <div className="flex items-center gap-3">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name, email, company, or role..."
          className="w-full sm:max-w-md rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
        />
      </div>

      <Alert message={error} onClose={() => setError('')} />

      {overdueCount > 0 && (
        <div className="bg-rose-50 border border-rose-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-sm text-rose-800">
          <span>
            You have <strong>{overdueCount}</strong> overdue follow-up reminder{overdueCount === 1 ? '' : 's'}.
          </span>
          <Link to="/reminders" className="font-semibold underline hover:text-rose-900">
            View overdue →
          </Link>
        </div>
      )}

      {loading ? (
        <Spinner label="Loading contacts..." />
      ) : contacts.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <p className="text-slate-700 font-medium">
            {search.trim() ? 'No contacts match your search.' : 'No contacts yet.'}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            {search.trim()
              ? 'Try a different keyword or clear the search filter.'
              : 'Click "+ New Contact" to add your first lead.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {contacts.map((contact) => (
            <div
              key={contact._id}
              className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col justify-between gap-4 hover:border-indigo-200 transition"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <Link
                    to={`/contacts/${contact._id}`}
                    className="text-base font-semibold text-slate-900 hover:text-indigo-600"
                  >
                    {contact.name}
                  </Link>
                </div>
                {(contact.jobTitle || contact.company) && (
                  <p className="mt-0.5 text-sm text-slate-600">
                    {[contact.jobTitle, contact.company].filter(Boolean).join(' · ')}
                  </p>
                )}

                <div className="mt-3 space-y-1 text-xs text-slate-500">
                  {contact.email && <p className="truncate">✉ {contact.email}</p>}
                  {contact.phone && <p>☎ {contact.phone}</p>}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <Link
                  to={`/contacts/${contact._id}`}
                  className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                >
                  Open workspace →
                </Link>
                <div className="flex items-center gap-2">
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
