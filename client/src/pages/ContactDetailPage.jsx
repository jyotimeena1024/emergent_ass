import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { deleteContact, fetchContact, updateContact } from '../api/contacts.js';
import { Alert, Spinner } from '../components/Feedback.jsx';
import ContactFormModal from '../components/ContactFormModal.jsx';

export default function ContactDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [contact, setContact] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    fetchContact(id)
      .then((data) => {
        if (active) setContact(data.contact);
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

  async function handleSave(payload) {
    const data = await updateContact(id, payload);
    setContact(data.contact);
    setEditing(false);
  }

  async function handleDelete() {
    if (!contact || !window.confirm(`Delete ${contact.name} and all related records?`)) return;
    try {
      await deleteContact(id);
      navigate('/contacts', { replace: true });
    } catch (err) {
      setError(err.message);
    }
  }

  if (loading) return <Spinner label="Loading contact..." />;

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
            onClick={handleDelete}
            className="px-3.5 py-2 rounded-lg border border-rose-200 text-sm font-medium text-rose-600 hover:bg-rose-50 cursor-pointer"
          >
            Delete
          </button>
        </div>
      </div>

      {editing && (
        <ContactFormModal
          initialContact={contact}
          onSave={handleSave}
          onClose={() => setEditing(false)}
        />
      )}
    </div>
  );
}
