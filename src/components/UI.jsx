import React from 'react';
import { X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatMoney, formatDate, getFundMemberStatus } from '../utils/helpers';

export function Modal({ title, onClose, children, width = 440 }) {
  return (
    <div className="modal-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ maxWidth: width }}>
        <div className="modal-head">
          <h3>{title}</h3>
          <button className="icon-btn" onClick={onClose} aria-label="Close"><X size={16} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function ProgressBar({ value, max, color }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div className="progress-track">
      <div className="progress-fill" style={{ width: `${pct}%`, background: color }} />
    </div>
  );
}

export function StatCard({ icon, iconBg, iconColor, value, label }) {
  return (
    <div className="card stat-card">
      <div className="stat-icon" style={{ background: iconBg, color: iconColor }}>{icon}</div>
      <div className="stat-value">{value}</div>
      <div className="stat-label">{label}</div>
    </div>
  );
}

export function TransactionRow({ icon, title, sub, amount }) {
  const positive = amount >= 0;
  return (
    <div className="txn-row">
      <div className="txn-icon">{icon}</div>
      <div>
        <div className="txn-title">{title}</div>
        <div className="txn-sub">{sub}</div>
      </div>
      <div className={`txn-amount ${positive ? 'pos' : 'neg'}`}>{formatMoney(amount)}</div>
    </div>
  );
}

export function FundStatusBadge({ fm }) {
  const status = getFundMemberStatus(fm);
  if (status === 'CLEAR') return <span className="badge badge-clear">Clear</span>;
  if (status === 'ACTIVE') return <span className="badge badge-active">Active loan · due {formatDate(fm.activeWithdrawal.dueDate)}</span>;
  return <span className="badge badge-default">Defaulted · banned</span>;
}

export function Toast() {
  const { toast } = useApp();
  if (!toast) return null;
  return <div className={`toast ${toast.kind}`}>{toast.message}</div>;
}

export function EmptyState({ children }) {
  return <div className="empty-state">{children}</div>;
}
