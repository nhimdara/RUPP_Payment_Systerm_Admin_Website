import { useEffect } from 'react';
import { X } from 'lucide-react';

export function formatMoney(amount) {
  const num = Number(amount || 0);
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
  }).format(num);
}

export function formatDateTime(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDate(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function StatusBadge({ status }) {
  const map = {
    CONFIRMED: { cls: 'badge-success', label: 'Confirmed' },
    COMPLETED: { cls: 'badge-success', label: 'Completed' },
    PAID: { cls: 'badge-success', label: 'Paid' },
    UP: { cls: 'badge-success', label: 'Up' },
    CONNECTED: { cls: 'badge-success', label: 'Connected' },
    VERIFIED: { cls: 'badge-info', label: 'Verified' },
    PENDING: { cls: 'badge-warning', label: 'Pending' },
    PARTIAL: { cls: 'badge-warning', label: 'Partial' },
    REJECTED: { cls: 'badge-danger', label: 'Rejected' },
    FAILED: { cls: 'badge-danger', label: 'Failed' },
    UNPAID: { cls: 'badge-danger', label: 'Unpaid' },
    REFUNDED: { cls: 'badge-purple', label: 'Refunded' },
    CANCELLED: { cls: 'badge-neutral', label: 'Cancelled' },
    ROLE_ADMIN: { cls: 'badge-danger', label: 'Admin' },
    ROLE_FINANCE_STAFF: { cls: 'badge-info', label: 'Finance staff' },
    ROLE_STUDENT: { cls: 'badge-neutral', label: 'Student' },
  };
  const cfg = map[status] || { cls: 'badge-neutral', label: status || 'Unknown' };
  return <span className={`badge ${cfg.cls}`}>{cfg.label}</span>;
}

export function StatCard({ label, value, hint, icon: Icon, tone = 'brand' }) {
  const tones = {
    brand: { bg: '#e8f6ee', color: '#0f8a4f' },
    success: { bg: '#e8f6ee', color: '#0f8a4f' },
    warning: { bg: '#fff6e5', color: '#b45f06' },
    info: { bg: '#e9f3fc', color: '#1d6fb8' },
    purple: { bg: '#f1edfc', color: '#6d4bc3' },
  };
  const t = tones[tone] || tones.brand;

  return (
    <div className="stat-card">
      <div>
        <div className="stat-label">{label}</div>
        <div className="stat-value">{value}</div>
        {hint && <div className="stat-hint">{hint}</div>}
      </div>
      {Icon && (
        <div className="stat-icon" style={{ background: t.bg, color: t.color }}>
          <Icon size={20} />
        </div>
      )}
    </div>
  );
}

export function Modal({ open, onClose, title, children, footer, wide = false }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose?.();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className={`modal-card ${wide ? 'wide' : ''}`} role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">{title}</h3>
          <button className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close modal">
            <X size={18} />
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div style={{ textAlign: 'center', padding: '44px 20px', color: 'var(--text-muted)' }}>
      {Icon && (
        <div
          style={{
            width: 48,
            height: 48,
            borderRadius: 12,
            background: 'var(--brand-soft)',
            display: 'inline-grid',
            placeItems: 'center',
            marginBottom: 12,
            color: 'var(--brand)',
          }}
        >
          <Icon size={22} />
        </div>
      )}
      <div style={{ fontWeight: 700, color: 'var(--text)', fontSize: 15 }}>{title}</div>
      {description && <div style={{ fontSize: 13.5, marginTop: 4 }}>{description}</div>}
      {action && <div style={{ marginTop: 14 }}>{action}</div>}
    </div>
  );
}
