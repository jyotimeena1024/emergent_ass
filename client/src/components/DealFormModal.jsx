import { useState } from 'react';
import { DEAL_STAGES } from '../api/deals.js';
import { Alert } from './Feedback.jsx';

export default function DealFormModal({
  contacts,
  initialDeal = null,
  defaultContactId = '',
  onSave,
  onClose,
}) {
  const isEditing = Boolean(initialDeal);

  const [form, setForm] = useState({
    contactId: initialDeal?.contactId?._id || initialDeal?.contactId || defaultContactId || contacts[0]?._id || '',
    title: initialDeal?.title || '',
    value: initialDeal?.value ?? '',
    stage: initialDeal?.stage || 'Lead',
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!form.contactId) {
      setError('Please select a contact.');
      return;
    }
    if (form.title.trim().length < 2) {
      setError('Deal title must be at least 2 characters.');
      return;
    }
    const numericValue = form.value === '' ? 0 : Number(form.value);
    if (Number.isNaN(numericValue) || numericValue < 0) {
      setError('Deal value must be 0 or greater.');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        contactId: form.contactId,
        title: form.title.trim(),
        value: numericValue,
        stage: form.stage,
      });
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-40 bg-slate-900/40 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-md p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-slate-900">
            {isEditing ? 'Edit Deal' : 'New Deal'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 text-lg cursor-pointer"
            aria-label="Close modal"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <Alert message={error} onClose={() => setError('')} />

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Contact <span className="text-rose-500">*</span>
            </label>
            <select
              value={form.contactId}
              onChange={(e) => setForm((p) => ({ ...p, contactId: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            >
              <option value="">Select a contact...</option>
              {contacts.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}{c.company ? ` (${c.company})` : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Deal Title <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="Annual Team License"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Value ($)</label>
              <input
                type="number"
                min="0"
                step="1"
                value={form.value}
                onChange={(e) => setForm((p) => ({ ...p, value: e.target.value }))}
                placeholder="5000"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Stage</label>
              <select
                value={form.stage}
                onChange={(e) => setForm((p) => ({ ...p, stage: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              >
                {DEAL_STAGES.map((stage) => (
                  <option key={stage} value={stage}>
                    {stage}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-lg bg-indigo-600 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Saving...' : isEditing ? 'Save Deal' : 'Create Deal'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
