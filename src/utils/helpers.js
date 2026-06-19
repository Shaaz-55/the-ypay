import { CURRENCY, FUND_PENALTY_PERCENT } from '../config';

export function formatMoney(amount) {
  const n = Number(amount) || 0;
  const sign = n < 0 ? '-' : '';
  return `${sign}${CURRENCY}${Math.abs(n).toLocaleString('en-IN', {
    maximumFractionDigits: 0,
  })}`;
}

export function formatDate(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function daysBetween(a, b) {
  const MS = 1000 * 60 * 60 * 24;
  return Math.ceil((new Date(b) - new Date(a)) / MS);
}

export function addDays(iso, days) {
  const d = new Date(iso);
  d.setDate(d.getDate() + days);
  return d.toISOString();
}

export function uid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 8)}`;
}

// ── Fund math ───────────────────────────────────────────────────────────
// A fund member can be in exactly one of these states at a time:
//   CLEAR    -> no active loan, free to withdraw (if not banned)
//   ACTIVE   -> has an unpaid withdrawal, not yet past due date
//   DEFAULTED-> withdrawal passed its due date unpaid; 20% penalty applied,
//               member is banned from joining/being added to OTHER groups
//               until the principal + penalty is fully repaid.

export function getFundMemberStatus(fm, now = new Date().toISOString()) {
  if (!fm) return 'CLEAR';
  if (!fm.activeWithdrawal) return 'CLEAR';
  if (fm.activeWithdrawal.defaulted) return 'DEFAULTED';
  if (new Date(now) > new Date(fm.activeWithdrawal.dueDate)) return 'DEFAULTED';
  return 'ACTIVE';
}

export function amountOwed(fm) {
  if (!fm || !fm.activeWithdrawal) return 0;
  return fm.activeWithdrawal.remaining;
}

export function calcPenalty(principal) {
  return Math.round((principal * FUND_PENALTY_PERCENT) / 100);
}
