import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchContacts } from '../api/contacts.js';
import {
  createDeal,
  DEAL_STAGES,
  deleteDeal,
  fetchDeals,
  updateDeal,
} from '../api/deals.js';
import DealFormModal from '../components/DealFormModal.jsx';
import { Alert, Spinner } from '../components/Feedback.jsx';

const STAGE_STYLES = {
  Lead: { border: 'border-t-slate-400', pill: 'bg-slate-200 text-slate-700' },
  Contacted: { border: 'border-t-sky-500', pill: 'bg-sky-100 text-sky-700' },
  Negotiation: { border: 'border-t-amber-500', pill: 'bg-amber-100 text-amber-800' },
  Won: { border: 'border-t-emerald-500', pill: 'bg-emerald-100 text-emerald-700' },
  Lost: { border: 'border-t-rose-500', pill: 'bg-rose-100 text-rose-700' },
};

function formatMoney(value) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(value || 0);
}

export default function PipelinePage() {
  const [deals, setDeals] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingDeal, setEditingDeal] = useState(null);
  const [movingId, setMovingId] = useState(null);
  const [draggedDealId, setDraggedDealId] = useState(null);
  const [dragOverStage, setDragOverStage] = useState(null);

  async function loadBoard() {
    setLoading(true);
    setError('');
    try {
      const [dealsRes, contactsRes] = await Promise.all([fetchDeals(), fetchContacts()]);
      setDeals(dealsRes.deals);
      setContacts(contactsRes.contacts);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadBoard();
  }, []);

  async function handleSave(payload) {
    if (editingDeal) {
      const res = await updateDeal(editingDeal._id, payload);
      setDeals((prev) => prev.map((d) => (d._id === editingDeal._id ? res.deal : d)));
    } else {
      const res = await createDeal(payload);
      setDeals((prev) => [res.deal, ...prev]);
    }
    setModalOpen(false);
    setEditingDeal(null);
  }

  async function handleMoveStage(dealId, nextStage) {
    const current = deals.find((d) => d._id === dealId);
    if (!current || current.stage === nextStage) return;

    setMovingId(dealId);
    setError('');
    try {
      const res = await updateDeal(dealId, { stage: nextStage });
      setDeals((prev) => prev.map((d) => (d._id === dealId ? res.deal : d)));
    } catch (err) {
      setError(err.message);
    } finally {
      setMovingId(null);
    }
  }

  async function handleDelete(deal) {
    if (!window.confirm(`Delete deal "${deal.title}"?`)) return;
    setError('');
    try {
      await deleteDeal(deal._id);
      setDeals((prev) => prev.filter((d) => d._id !== deal._id));
    } catch (err) {
      setError(err.message);
    }
  }

  const openValue = deals
    .filter((d) => d.stage !== 'Lost' && d.stage !== 'Won')
    .reduce((sum, d) => sum + (Number(d.value) || 0), 0);
  const wonValue = deals
    .filter((d) => d.stage === 'Won')
    .reduce((sum, d) => sum + (Number(d.value) || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Deal Pipeline</h1>
          <p className="text-sm text-slate-600">
            Drag cards across columns or use the stage selector to update deal progress.
          </p>
        </div>

        <button
          type="button"
          disabled={contacts.length === 0}
          onClick={() => {
            setEditingDeal(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:from-indigo-700 hover:to-violet-700 disabled:opacity-50 transition cursor-pointer"
        >
          + New Deal
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Total Deals</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">{deals.length}</p>
        </div>
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Open Pipeline</p>
          <p className="mt-1 text-2xl font-bold text-indigo-700">{formatMoney(openValue)}</p>
        </div>
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Won Revenue</p>
          <p className="mt-1 text-2xl font-bold text-emerald-700">{formatMoney(wonValue)}</p>
        </div>
      </div>

      <Alert message={error} onClose={() => setError('')} />

      {!loading && contacts.length === 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-800">
          You need at least one contact before creating a deal.{' '}
          <Link to="/contacts" className="font-semibold underline">
            Create a contact first
          </Link>
          .
        </div>
      )}

      {loading ? (
        <Spinner label="Loading pipeline..." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4 items-start">
          {DEAL_STAGES.map((stage) => {
            const stageDeals = deals.filter((d) => d.stage === stage);
            const totalValue = stageDeals.reduce((sum, d) => sum + (Number(d.value) || 0), 0);
            const isDragTarget = dragOverStage === stage;

            return (
              <section
                key={stage}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverStage(stage);
                }}
                onDragLeave={() => setDragOverStage(null)}
                onDrop={() => {
                  setDragOverStage(null);
                  if (draggedDealId) {
                    handleMoveStage(draggedDealId, stage);
                    setDraggedDealId(null);
                  }
                }}
                className={`bg-slate-100/80 border border-slate-200 border-t-4 ${STAGE_STYLES[stage].border} rounded-2xl p-3 min-h-[290px] flex flex-col gap-3 transition ${
                  isDragTarget ? 'ring-2 ring-indigo-400 bg-indigo-50/40' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-2 px-1">
                  <div>
                    <h2 className="text-sm font-bold text-slate-800">{stage}</h2>
                    <p className="text-xs text-slate-500 font-medium">{formatMoney(totalValue)}</p>
                  </div>
                  <span
                    className={`inline-flex items-center justify-center h-6 min-w-6 px-2 rounded-full text-xs font-bold ${STAGE_STYLES[stage].pill}`}
                  >
                    {stageDeals.length}
                  </span>
                </div>

                <div className="space-y-2.5 flex-1">
                  {stageDeals.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-8 border border-dashed border-slate-300 rounded-xl">
                      Drop deal here
                    </p>
                  ) : (
                    stageDeals.map((deal) => (
                      <article
                        key={deal._id}
                        draggable
                        onDragStart={() => setDraggedDealId(deal._id)}
                        onDragEnd={() => {
                          setDraggedDealId(null);
                          setDragOverStage(null);
                        }}
                        className="bg-white border border-slate-200/90 rounded-xl p-3.5 shadow-2xs hover:shadow-md hover:border-indigo-200 space-y-2.5 transition cursor-grab active:cursor-grabbing"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-semibold text-slate-900 leading-snug">
                            {deal.title}
                          </h3>
                          <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md whitespace-nowrap">
                            {formatMoney(deal.value)}
                          </span>
                        </div>

                        {deal.contactId && (
                          <Link
                            to={`/contacts/${deal.contactId._id}`}
                            className="block text-xs text-indigo-600 hover:underline truncate"
                          >
                            {deal.contactId.name}
                            {deal.contactId.company ? ` · ${deal.contactId.company}` : ''}
                          </Link>
                        )}

                        <div className="pt-1 border-t border-slate-100 flex items-center justify-between gap-2">
                          <select
                            aria-label={`Move ${deal.title} stage`}
                            value={deal.stage}
                            disabled={movingId === deal._id}
                            onChange={(e) => handleMoveStage(deal._id, e.target.value)}
                            className="text-xs rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-slate-700 focus:border-indigo-500 focus:outline-none"
                          >
                            {DEAL_STAGES.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingDeal(deal);
                                setModalOpen(true);
                              }}
                              className="text-xs text-slate-500 hover:text-slate-900 cursor-pointer"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(deal)}
                              className="text-xs text-rose-600 hover:text-rose-700 cursor-pointer"
                            >
                              Del
                            </button>
                          </div>
                        </div>
                      </article>
                    ))
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {modalOpen && (
        <DealFormModal
          contacts={contacts}
          initialDeal={editingDeal}
          onSave={handleSave}
          onClose={() => {
            setModalOpen(false);
            setEditingDeal(null);
          }}
        />
      )}
    </div>
  );
}
