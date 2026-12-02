import React from 'react';
import { AlertCircle, CheckCircle2, AlertTriangle, X } from 'lucide-react';

/**
 * Reusable in-app status banner for success, error, or warning feedback.
 */
export function Banner({ feedback, onClose }) {
  if (!feedback || !feedback.message) return null;

  const isError = feedback.type === 'error';
  const isWarning = feedback.type === 'warning';

  const bg = isError
    ? 'rgba(244, 63, 94, 0.12)'
    : isWarning
      ? 'rgba(245, 158, 11, 0.12)'
      : 'rgba(16, 185, 129, 0.12)';
  const border = isError
    ? 'rgba(244, 63, 94, 0.35)'
    : isWarning
      ? 'rgba(245, 158, 11, 0.35)'
      : 'rgba(16, 185, 129, 0.35)';
  const color = isError ? '#be123c' : isWarning ? '#b45309' : '#047857';

  const Icon = isError ? AlertCircle : isWarning ? AlertTriangle : CheckCircle2;

  return (
    <div
      role="alert"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '0.75rem',
        padding: '0.75rem 1rem',
        borderRadius: 8,
        background: bg,
        border: `1px solid ${border}`,
        color,
        fontSize: '0.85rem',
        fontWeight: 600,
        marginBottom: '1rem'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <Icon size={16} />
        <span>{feedback.message}</span>
      </div>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Dismiss message"
          style={{
            background: 'transparent',
            border: 'none',
            color: 'inherit',
            cursor: 'pointer',
            padding: 2,
            display: 'flex',
            alignItems: 'center'
          }}
        >
          <X size={15} />
        </button>
      )}
    </div>
  );
}

/**
 * Reusable in-app confirmation modal replacing native window.confirm.
 */
export function ConfirmModal({ isOpen, title, message, confirmLabel = 'Delete', onConfirm, onCancel, loading = false }) {
  if (!isOpen) return null;

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true">
      <div className="modal-content" style={{ maxWidth: 420 }}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <AlertTriangle size={18} color="#dc2626" />
            <h3>{title || 'Confirm Action'}</h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '1.25rem' }}
          >
            &times;
          </button>
        </div>

        <div className="modal-body" style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
          {message}
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={loading}>
            Cancel
          </button>
          <button type="button" className="btn btn-danger" onClick={onConfirm} disabled={loading}>
            {loading ? 'Processing...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
