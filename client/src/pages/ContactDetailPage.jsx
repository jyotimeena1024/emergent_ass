import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { deleteContact, fetchContact, updateContact } from '../api/contacts.js';
import { draftFollowUpEmailApi, summarizeContactNotesApi } from '../api/ai.js';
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

function getInitials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('') || '?';
}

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

  const [summary, setSummary] = useState('');
  const [summarizing, setSummarizing] = useState(false);
  const [aiSummaryError, setAiSummaryError] = useState('');

  const [emailGoal, setEmailGoal] = useState('');
  const [emailTone, setEmailTone] = useState('professional');
  const [emailDraft, setEmailDraft] = useState(null);
  const [draftingEmail, setDraftingEmail] = useState(false);
  const [aiEmailError, setAiEmailError] = useState('');
  const [copied, setCopied] = useState(false);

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

  async function handleSummarizeNotes() {
    setAiSummaryError('');
    setSummarizing(true);
    try {
      const res = await summarizeContactNotesApi(id);
      setSummary(res.summary);
    } catch (err) {
      setAiSummaryError(err.message);
    } finally {
      setSummarizing(false);
    }
  }

  async function handleDraftEmail(e) {
    e.preventDefault();
    setAiEmailError('');
    setCopied(false);
    setDraftingEmail(true);
    try {
      const res = await draftFollowUpEmailApi(id, {
        goal: emailGoal.trim(),
        tone: emailTone,
      });
      setEmailDraft(res);
    } catch (err) {
      setAiEmailError(err.message);
    } finally {
      setDraftingEmail(false);
    }
  }

  async function handleCopyEmail() {
    if (!emailDraft) return;
    try {
      await navigator.clipboard.writeText(`Subject: ${emailDraft.subject}\n\n${emailDraft.body}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setAiEmailError('Could not copy automatically. Please select and copy the text below.');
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

  const openDealsValue = deals
    .filter((d) => d.stage !== 'Lost')
    .reduce((sum, d) => sum + (Number(d.value) || 0), 0);

  return (
    <div className="space-y-6">
      <div>
        <Link to="/contacts" className="text-sm font-medium text-indigo-600 hover:underline">
          ← Back to Contacts
        </Link>
      </div>

      <Alert message={error} onClose={() => setError('')} />

      <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="h-14 w-14 shrink-0 rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex items-center justify-center text-lg font-bold shadow-xs">
            {getInitials(contact.name)}
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">{contact.name}</h1>
            {(contact.jobTitle || contact.company) && (
              <p className="mt-0.5 text-sm text-slate-600">
                {[contact.jobTitle, contact.company].filter(Boolean).join(' at ')}
              </p>
            )}
            <div className="mt-2.5 flex flex-wrap gap-2 text-xs text-slate-600">
              {contact.email && (
                <span className="bg-slate-100 rounded-lg px-2.5 py-1">✉ {contact.email}</span>
              )}
              {contact.phone && (
                <span className="bg-slate-100 rounded-lg px-2.5 py-1">☎ {contact.phone}</span>
              )}
              <span className="bg-emerald-50 text-emerald-700 font-medium rounded-lg px-2.5 py-1">
                {deals.length} deal{deals.length === 1 ? '' : 's'} · ${openDealsValue.toLocaleString()}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="px-3.5 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Edit
          </button>
          <button
            type="button"
            onClick={handleDeleteContact}
            className="px-3.5 py-2 rounded-xl border border-rose-200 text-sm font-medium text-rose-600 hover:bg-rose-50 cursor-pointer"
          >
            Delete
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <section className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-2xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-slate-900">Notes ({notes.length})</h2>
              <button
                type="button"
                onClick={handleSummarizeNotes}
                disabled={summarizing || notes.length === 0}
                className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 text-xs font-semibold text-white shadow-2xs hover:from-violet-700 hover:to-indigo-700 disabled:opacity-50 transition cursor-pointer"
              >
                {summarizing ? 'Summarizing...' : '✨ Summarize Notes (AI)'}
              </button>
            </div>

            <Alert message={aiSummaryError} onClose={() => setAiSummaryError('')} />

            {summary && (
              <div className="bg-gradient-to-br from-violet-50 to-indigo-50/70 border border-violet-200 rounded-xl p-4 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wide text-violet-800">
                    ✨ AI Notes Summary
                  </span>
                  <button
                    type="button"
                    onClick={() => setSummary('')}
                    className="text-xs text-violet-600 hover:underline cursor-pointer"
                  >
                    Hide
                  </button>
                </div>
                <p className="text-sm text-slate-800 whitespace-pre-wrap leading-relaxed">{summary}</p>
              </div>
            )}

            <form onSubmit={handleAddNote} className="space-y-3" noValidate>
              <Alert message={noteError} onClose={() => setNoteError('')} />
              <textarea
                rows={3}
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="Log a call summary, meeting takeaway, or next step..."
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={addingNote}
                  className="px-4 py-2 rounded-xl bg-indigo-600 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
                >
                  {addingNote ? 'Saving...' : 'Add Note'}
                </button>
              </div>
            </form>

            {notes.length === 0 ? (
              <p className="text-sm text-slate-500 py-5 text-center border border-dashed border-slate-200 rounded-xl">
                No notes recorded for {contact.name} yet.
              </p>
            ) : (
              <ul className="space-y-3">
                {notes.map((note) => (
                  <li key={note._id} className="border border-slate-200 rounded-xl p-4 bg-slate-50/70">
                    <p className="text-sm text-slate-800 whitespace-pre-wrap leading-relaxed">{note.content}</p>
                    <div className="mt-2.5 flex items-center justify-between text-xs text-slate-500">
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

          <section className="bg-white border border-violet-200/80 rounded-2xl p-6 shadow-2xs space-y-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">✨ AI Follow-up Email Drafter</h2>
              <p className="text-xs text-slate-500">
                Uses this contact&apos;s notes and active deals to draft a tailored follow-up email.
              </p>
            </div>

            <Alert message={aiEmailError} onClose={() => setAiEmailError('')} />

            <form onSubmit={handleDraftEmail} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                value={emailGoal}
                onChange={(e) => setEmailGoal(e.target.value)}
                placeholder="Optional goal (e.g. share pricing & book demo)"
                className="sm:col-span-2 rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
              <select
                value={emailTone}
                onChange={(e) => setEmailTone(e.target.value)}
                aria-label="Email tone"
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="professional">Professional</option>
                <option value="friendly">Friendly</option>
                <option value="concise">Concise</option>
              </select>
              <div className="sm:col-span-3 flex justify-end">
                <button
                  type="submit"
                  disabled={draftingEmail}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 text-sm font-semibold text-white hover:from-violet-700 hover:to-indigo-700 disabled:opacity-60 cursor-pointer"
                >
                  {draftingEmail ? 'Drafting email...' : 'Draft Follow-up Email'}
                </button>
              </div>
            </form>

            {emailDraft && (
              <div className="border border-violet-200 bg-violet-50/50 rounded-xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wide text-violet-800">
                    Generated Draft
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleCopyEmail}
                      className="px-2.5 py-1 rounded-lg border border-violet-300 bg-white text-xs font-medium text-violet-700 hover:bg-violet-50 cursor-pointer"
                    >
                      {copied ? 'Copied!' : 'Copy'}
                    </button>
                    {contact.email && (
                      <a
                        href={`mailto:${encodeURIComponent(contact.email)}?subject=${encodeURIComponent(emailDraft.subject)}&body=${encodeURIComponent(emailDraft.body)}`}
                        className="px-2.5 py-1 rounded-lg bg-violet-600 text-xs font-medium text-white hover:bg-violet-700"
                      >
                        Open in Mail
                      </a>
                    )}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Subject</label>
                  <input
                    type="text"
                    value={emailDraft.subject}
                    onChange={(e) => setEmailDraft((prev) => ({ ...prev, subject: e.target.value }))}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Body</label>
                  <textarea
                    rows={7}
                    value={emailDraft.body}
                    onChange={(e) => setEmailDraft((prev) => ({ ...prev, body: e.target.value }))}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm leading-relaxed"
                  />
                </div>
              </div>
            )}
          </section>
        </div>

        <section className="space-y-6">
          <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-2xs space-y-4">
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
              <p className="text-sm text-slate-500 py-4 text-center border border-dashed border-slate-200 rounded-xl">
                No deals linked yet.
              </p>
            ) : (
              <ul className="space-y-3">
                {deals.map((deal) => (
                  <li key={deal._id} className="border border-slate-200 rounded-xl p-3 space-y-2 bg-slate-50/50">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-900">{deal.title}</span>
                      <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
                        ${Number(deal.value || 0).toLocaleString()}
                      </span>
                    </div>
                    <select
                      aria-label={`Stage for ${deal.title}`}
                      value={deal.stage}
                      onChange={(e) => handleDealStageChange(deal._id, e.target.value)}
                      className="w-full text-xs rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-slate-700"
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

          <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-2xs space-y-4">
            <h2 className="text-lg font-bold text-slate-900">Follow-up Reminders</h2>
            <form onSubmit={handleAddReminder} className="space-y-2" noValidate>
              <input
                type="text"
                value={remTitle}
                onChange={(e) => setRemTitle(e.target.value)}
                placeholder="Reminder title..."
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                type="datetime-local"
                value={remDueDate}
                onChange={(e) => setRemDueDate(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <button
                type="submit"
                disabled={addingRem}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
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
                      className={`border rounded-xl p-2.5 text-xs flex items-start justify-between gap-2 ${
                        overdue ? 'border-rose-300 bg-rose-50/50' : 'border-slate-200'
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
