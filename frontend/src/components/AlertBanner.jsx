export default function AlertBanner({ type = 'error', message, onClose }) {
  if (!message) return null;

  const styles = {
    error: 'border-rose-200 bg-rose-50 text-rose-800',
    success: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    info: 'border-indigo-200 bg-indigo-50 text-indigo-800',
    warning: 'border-amber-200 bg-amber-50 text-amber-800',
  };

  return (
    <div
      role="alert"
      className={`flex items-start justify-between gap-3 rounded-lg border px-4 py-3 text-sm ${styles[type] || styles.info}`}
    >
      <span>{message}</span>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          className="text-current opacity-70 hover:opacity-100 font-semibold leading-none"
          aria-label="Dismiss message"
        >
          ×
        </button>
      )}
    </div>
  );
}
