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
    CONFIRMED: { cls: 'badge-success', label: 'CONFIRMED' },
    COMPLETED: { cls: 'badge-success', label: 'COMPLETED' },
    PAID: { cls: 'badge-success', label: 'PAID' },
    UP: { cls: 'badge-success', label: 'UP' },
    CONNECTED: { cls: 'badge-success', label: 'CONNECTED' },
    VERIFIED: { cls: 'badge-info', label: 'VERIFIED' },
    PENDING: { cls: 'badge-warning', label: 'PENDING' },
    PARTIAL: { cls: 'badge-warning', label: 'PARTIAL' },
    REJECTED: { cls: 'badge-danger', label: 'REJECTED' },
    FAILED: { cls: 'badge-danger', label: 'FAILED' },
    UNPAID: { cls: 'badge-danger', label: 'UNPAID' },
    REFUNDED: { cls: 'badge-purple', label: 'REFUNDED' },
    CANCELLED: { cls: 'badge-neutral', label: 'CANCELLED' },
    ROLE_ADMIN: { cls: 'badge-danger', label: 'ADMIN' },
    ROLE_FINANCE_STAFF: { cls: 'badge-info', label: 'FINANCE STAFF' },
    ROLE_STUDENT: { cls: 'badge-neutral', label: 'STUDENT' },
  };
  const cfg = map[status] || { cls: 'badge-neutral', label: status || 'UNKNOWN' };
  return <span className={`badge ${cfg.cls}`}>{cfg.label}</span>;
}

export function StatCard({ label, value, hint, icon: Icon, tone = 'brand' }) {
  const tones = {
    brand: { bg: '#fef2f2', color: '#8b1e24' },
    success: { bg: '#ecfdf5', color: '#059669' },
    warning: { bg: '#fffbeb', color: '#d97706' },
    info: { bg: '#eff6ff', color: '#2563eb' },
    purple: { bg: '#f5f3ff', color: '#7c3aed' },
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
  if (!open) return null;
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className={`modal-card ${wide ? 'wide' : ''}`} onClick={(e) => e.stopPropagation()}>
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
            background: 'var(--surface-muted)',
            display: 'inline-grid',
            placeItems: 'center',
            marginBottom: 12,
            color: 'var(--text-secondary)',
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
