export function Spinner({ label = 'Loading...' }) {
  return (
    <div className="flex items-center justify-center gap-2 text-sm text-slate-600 py-6">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
      <span>{label}</span>
    </div>
  );
}

export function Alert({ type = 'error', message, onClose }) {
  if (!message) return null;

  const styles =
    type === 'success'
      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
      : 'bg-rose-50 border-rose-200 text-rose-800';

  return (
    <div className={`border rounded-lg px-3.5 py-2.5 text-sm flex items-start justify-between gap-3 ${styles}`} role="alert">
      <span>{message}</span>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          className="text-xs font-medium opacity-75 hover:opacity-100 cursor-pointer"
          aria-label="Dismiss message"
        >
          ✕
        </button>
      )}
    </div>
  );
}
