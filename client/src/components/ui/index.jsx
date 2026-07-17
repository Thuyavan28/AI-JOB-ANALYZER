// Shared UI components barrel export

// SkillBadge
export function SkillBadge({ skill, type = 'gray', showDot = false, onClick }) {
  const typeMap = {
    green: 'badge-green',
    yellow: 'badge-yellow',
    red: 'badge-red',
    blue: 'badge-blue',
    purple: 'badge-purple',
    gray: 'badge-gray',
  };

  const dotColors = { green: '#10b981', yellow: '#f59e0b', red: '#ef4444', blue: '#3b82f6', purple: '#8b5cf6', gray: '#6060a0' };

  return (
    <span
      className={`badge ${typeMap[type] || 'badge-gray'}`}
      onClick={onClick}
      style={{ cursor: onClick ? 'pointer' : 'default' }}
    >
      {showDot && (
        <span style={{
          width: 6, height: 6, borderRadius: '50%',
          background: dotColors[type] || dotColors.gray, flexShrink: 0,
        }} />
      )}
      {skill}
    </span>
  );
}

// ProgressBar
export function ProgressBar({ value = 0, max = 100, color, showLabel = true, height = 6 }) {
  const pct = Math.min(100, Math.max(0, (value / max) * 100));
  const getColor = () => {
    if (color) return color;
    if (pct >= 70) return 'var(--green)';
    if (pct >= 40) return 'var(--yellow)';
    return 'var(--red)';
  };

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <div className="progress-bar-track" style={{ flex: 1, height }}>
        <div style={{
          width: `${pct}%`,
          height: '100%',
          background: getColor(),
          borderRadius: height / 2,
          transition: 'width 600ms cubic-bezier(0.4,0,0.2,1)',
          boxShadow: `0 0 10px ${getColor()}60`,
        }} />
      </div>
      {showLabel && (
        <span style={{ fontSize: 12, color: 'var(--text-secondary)', minWidth: 32 }}>{Math.round(pct)}%</span>
      )}
    </div>
  );
}

// LoadingSkeleton
export function LoadingSkeleton({ width = '100%', height = 20, borderRadius = 8, style = {} }) {
  return <div className="skeleton" style={{ width, height, borderRadius, ...style }} />;
}

// EmptyState
export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div style={{
      textAlign: 'center', padding: '60px 24px',
      display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16,
    }}>
      {Icon && (
        <div style={{
          width: 72, height: 72, borderRadius: '50%',
          background: 'rgba(99,102,241,0.1)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <Icon size={32} color="var(--brand-primary)" />
        </div>
      )}
      <div>
        <div style={{ fontSize: 18, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 8 }}>{title}</div>
        {description && <div style={{ fontSize: 14, color: 'var(--text-muted)', maxWidth: 380, margin: '0 auto' }}>{description}</div>}
      </div>
      {action}
    </div>
  );
}

// ErrorState
export function ErrorState({ message, onRetry }) {
  return (
    <div style={{
      textAlign: 'center', padding: 40,
      background: 'var(--red-muted)', borderRadius: 16,
      border: '1px solid rgba(239,68,68,0.3)',
    }}>
      <div style={{ fontSize: 14, color: 'var(--red)', marginBottom: 12 }}>⚠️ {message}</div>
      {onRetry && (
        <button className="btn btn-danger btn-sm" onClick={onRetry}>Try Again</button>
      )}
    </div>
  );
}

// Spinner
export function Spinner({ size = 20 }) {
  return <div className="spinner" style={{ width: size, height: size }} />;
}

// ScoreCard
export function ScoreCard({ label, score, maxScore = 100, icon: Icon, color }) {
  const pct = Math.round((score / maxScore) * 100);
  const c = color || (pct >= 70 ? 'var(--green)' : pct >= 40 ? 'var(--yellow)' : 'var(--red)');

  return (
    <div className="glass-card" style={{ padding: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {Icon && <Icon size={16} color={c} />}
          <span style={{ fontSize: 13, color: 'var(--text-secondary)', fontWeight: 500 }}>{label}</span>
        </div>
        <span style={{ fontSize: 18, fontWeight: 700, color: c }}>{score}%</span>
      </div>
      <ProgressBar value={score} max={maxScore} color={c} showLabel={false} />
    </div>
  );
}

// Modal
export function Modal({ open, onClose, title, children, maxWidth = 560 }) {
  if (!open) return null;
  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-box" style={{ maxWidth }}>
        <div style={{
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          padding: '20px 24px 0',
        }}>
          <h2 style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)' }}>{title}</h2>
          <button className="btn btn-ghost btn-icon" onClick={onClose}>✕</button>
        </div>
        <div style={{ padding: '16px 24px 24px' }}>{children}</div>
      </div>
    </div>
  );
}

// ConfirmDialog
export function ConfirmDialog({ open, onClose, onConfirm, title, message, confirmLabel = 'Confirm', danger = false }) {
  if (!open) return null;
  return (
    <Modal open={open} onClose={onClose} title={title} maxWidth={400}>
      <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginBottom: 20 }}>{message}</p>
      <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
        <button className="btn btn-secondary btn-sm" onClick={onClose}>Cancel</button>
        <button className={`btn ${danger ? 'btn-danger' : 'btn-primary'} btn-sm`} onClick={onConfirm}>
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
