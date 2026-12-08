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

const STAGE_BADGES = {
  Lead: 'border-t-slate-400',
  Contacted: 'border-t-sky-500',
  Negotiation: 'border-t-amber-500',
  Won: 'border-t-emerald-500',
  Lost: 'border-t-rose-500',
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

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Deal Pipeline</h1>
          <p className="text-sm text-slate-600">
            Drag cards or use the stage selector to move deals across stages.
          </p>
        </div>

        <button
          type="button"
          disabled={contacts.length === 0}
          onClick={() => {
            setEditingDeal(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center justify-center rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
        >
          + New Deal
        </button>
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

            return (
              <section
                key={stage}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (draggedDealId) {
                    handleMoveStage(draggedDealId, stage);
                    setDraggedDealId(null);
                  }
                }}
                className={`bg-slate-100/80 border border-slate-200 border-t-4 ${STAGE_BADGES[stage]} rounded-xl p-3 min-h-[260px] flex flex-col gap-3`}
              >
                <div className="flex items-center justify-between gap-2 px-1">
                  <div>
                    <h2 className="text-sm font-bold text-slate-800">{stage}</h2>
                    <p className="text-xs text-slate-500">{formatMoney(totalValue)}</p>
                  </div>
                  <span className="inline-flex items-center justify-center h-6 min-w-6 px-2 rounded-full bg-white border border-slate-200 text-xs font-semibold text-slate-700">
                    {stageDeals.length}
                  </span>
                </div>

                <div className="space-y-2.5 flex-1">
                  {stageDeals.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-8 border border-dashed border-slate-300 rounded-lg">
                      No deals
                    </p>
                  ) : (
                    stageDeals.map((deal) => (
                      <article
                        key={deal._id}
                        draggable
                        onDragStart={() => setDraggedDealId(deal._id)}
                        onDragEnd={() => setDraggedDealId(null)}
                        className="bg-white border border-slate-200 rounded-lg p-3 shadow-2xs space-y-2 cursor-grab active:cursor-grabbing"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-semibold text-slate-900 leading-snug">
                            {deal.title}
                          </h3>
                          <span className="text-xs font-semibold text-emerald-700 whitespace-nowrap">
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

                        <div className="pt-1 flex items-center justify-between gap-2">
                          <select
                            aria-label={`Move ${deal.title} stage`}
                            value={deal.stage}
                            disabled={movingId === deal._id}
                            onChange={(e) => handleMoveStage(deal._id, e.target.value)}
                            className="text-xs rounded border border-slate-200 bg-slate-50 px-1.5 py-1 text-slate-700 focus:border-indigo-500 focus:outline-none"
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
