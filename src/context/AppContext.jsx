import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { buildSeedState } from '../data/seed';
import { uid, addDays, calcPenalty, getFundMemberStatus } from '../utils/helpers';

const STORAGE_KEY = 'ypay_state_v1';
const AppCtx = createContext(null);

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    console.warn('Could not read saved state, starting fresh.', e);
  }
  return buildSeedState();
}

export function AppProvider({ children }) {
  const [state, setState] = useState(loadState);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  // Sweep for newly-overdue fund withdrawals every time the app loads / state changes.
  useEffect(() => {
    setState((prev) => applyDefaultSweep(prev));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function notify(message, kind = 'info') {
    setToast({ message, kind, id: uid('toast') });
    window.clearTimeout(notify._t);
    notify._t = window.setTimeout(() => setToast(null), 3500);
  }

  // ── Wallet actions ───────────────────────────────────────────────────
  function addMoney(amount, label = 'Money Added to Wallet') {
    if (amount <= 0) return notify('Enter an amount greater than zero.', 'error');
    setState((prev) => ({
      ...prev,
      user: { ...prev.user, balance: prev.user.balance + amount },
      transactions: [
        { id: uid('tx'), type: 'income', title: label, amount, date: new Date().toISOString(), category: 'Top-up' },
        ...prev.transactions,
      ],
    }));
    notify(`Added ₹${amount.toLocaleString('en-IN')} to your wallet.`, 'success');
  }

  function sendMoney(friendId, amount, note) {
    setState((prev) => {
      if (amount <= 0) {
        notify('Enter an amount greater than zero.', 'error');
        return prev;
      }
      if (amount > prev.user.balance) {
        notify('Insufficient balance for this transfer.', 'error');
        return prev;
      }
      const friend = prev.friends.find((f) => f.id === friendId);
      return {
        ...prev,
        user: { ...prev.user, balance: prev.user.balance - amount },
        transactions: [
          {
            id: uid('tx'),
            type: 'expense',
            title: `Sent to ${friend ? friend.name : 'Unknown'}${note ? ` — ${note}` : ''}`,
            amount: -amount,
            date: new Date().toISOString(),
            category: 'Transfer',
          },
          ...prev.transactions,
        ],
      };
    });
  }

  function addFriend(name) {
    if (!name.trim()) return;
    setState((prev) => ({
      ...prev,
      friends: [...prev.friends, { id: uid('fr'), name: name.trim(), bannedFromGroups: false }],
    }));
    notify(`${name.trim()} added to friends.`, 'success');
  }

  // ── Groups & Splits ──────────────────────────────────────────────────
  function createGroup(name, memberIds) {
    let blocked = [];
    setState((prev) => {
      blocked = memberIds.filter((id) => isBanned(prev, id));
      if (blocked.length) return prev;
      const group = {
        id: uid('grp'),
        name,
        memberIds: ['me', ...memberIds.filter((id) => id !== 'me')],
        fundEnabled: false,
        fundConfig: null,
        fundMembers: {},
        fundLedger: [],
        splits: [],
      };
      return { ...prev, groups: [...prev.groups, group] };
    });
    if (blocked.length) {
      notify('Some selected members are banned from joining new groups (unpaid fund default).', 'error');
      return false;
    }
    notify(`Group "${name}" created.`, 'success');
    return true;
  }

  function createSplit(groupId, { title, totalAmount, paidBy, memberIds }) {
    setState((prev) => {
      const groups = prev.groups.map((g) => {
        if (g.id !== groupId) return g;
        const share = Math.round(totalAmount / memberIds.length);
        const shares = {};
        const settled = {};
        memberIds.forEach((id, i) => {
          // give any rounding remainder to the last person
          shares[id] = i === memberIds.length - 1 ? totalAmount - share * (memberIds.length - 1) : share;
          settled[id] = id === paidBy;
        });
        const split = { id: uid('sp'), title, totalAmount, paidBy, shares, settled, date: new Date().toISOString() };
        return { ...g, splits: [split, ...g.splits] };
      });
      return { ...prev, groups };
    });
    notify('Split created.', 'success');
  }

  function settleSplit(groupId, splitId, memberId) {
    setState((prev) => {
      const groups = prev.groups.map((g) => {
        if (g.id !== groupId) return g;
        const splits = g.splits.map((s) => {
          if (s.id !== splitId) return s;
          return { ...s, settled: { ...s.settled, [memberId]: true } };
        });
        return { ...g, splits };
      });
      let user = prev.user;
      let transactions = prev.transactions;
      if (memberId === 'me') {
        const g = prev.groups.find((gr) => gr.id === groupId);
        const s = g.splits.find((sp) => sp.id === splitId);
        const amount = s.shares['me'];
        const payer = prev.friends.find((f) => f.id === s.paidBy);
        user = { ...user, balance: user.balance - amount };
        transactions = [
          { id: uid('tx'), type: 'expense', title: `Settled split with ${payer ? payer.name : 'group'} — ${s.title}`, amount: -amount, date: new Date().toISOString(), category: 'Split' },
          ...transactions,
        ];
      }
      return { ...prev, groups, user, transactions };
    });
    notify('Marked as settled.', 'success');
  }

  // ── Fund feature ─────────────────────────────────────────────────────
  function enableFund(groupId, config) {
    setState((prev) => {
      const groups = prev.groups.map((g) => {
        if (g.id !== groupId) return g;
        const fundMembers = {};
        g.memberIds.forEach((id) => { fundMembers[id] = { totalContributed: 0, activeWithdrawal: null }; });
        return { ...g, fundEnabled: true, fundConfig: config, fundMembers, fundLedger: [] };
      });
      return { ...prev, groups };
    });
    notify('Group fund enabled.', 'success');
  }

  function fundContribute(groupId, memberId, amount) {
    setState((prev) => {
      if (amount <= 0) { notify('Enter an amount greater than zero.', 'error'); return prev; }
      if (memberId === 'me' && amount > prev.user.balance) { notify('Insufficient wallet balance.', 'error'); return prev; }

      const groups = prev.groups.map((g) => {
        if (g.id !== groupId) return g;
        const fm = g.fundMembers[memberId] || { totalContributed: 0, activeWithdrawal: null };
        const fundMembers = { ...g.fundMembers, [memberId]: { ...fm, totalContributed: fm.totalContributed + amount } };
        const fundLedger = [{ id: uid('fl'), memberId, type: 'contribution', amount, date: new Date().toISOString() }, ...g.fundLedger];
        return { ...g, fundMembers, fundLedger };
      });

      let user = prev.user;
      let transactions = prev.transactions;
      if (memberId === 'me') {
        const g = prev.groups.find((gr) => gr.id === groupId);
        user = { ...user, balance: user.balance - amount };
        transactions = [{ id: uid('tx'), type: 'expense', title: `Fund Contribution — ${g.name}`, amount: -amount, date: new Date().toISOString(), category: 'Fund' }, ...transactions];
      }
      return { ...prev, groups, user, transactions };
    });
  }

  function fundWithdraw(groupId, memberId, amount) {
    setState((prev) => {
      const group = prev.groups.find((g) => g.id === groupId);
      if (!group) return prev;
      const fm = group.fundMembers[memberId];
      const status = getFundMemberStatus(fm);
      if (status !== 'CLEAR') {
        notify('You must fully repay your current withdrawal before borrowing again.', 'error');
        return prev;
      }
      if (amount <= 0 || amount > group.fundConfig.withdrawalCap) {
        notify(`Withdrawal must be between ₹1 and the cap of ₹${group.fundConfig.withdrawalCap.toLocaleString('en-IN')}.`, 'error');
        return prev;
      }
      const pool = computePoolBalance(group);
      if (amount > pool) {
        notify('Not enough funds left in the group pool right now.', 'error');
        return prev;
      }

      const dueDate = addDays(new Date().toISOString(), group.fundConfig.repaymentDeadlineDays);
      const groups = prev.groups.map((g) => {
        if (g.id !== groupId) return g;
        const fundMembers = {
          ...g.fundMembers,
          [memberId]: {
            ...fm,
            activeWithdrawal: { id: uid('wd'), amount, remaining: amount, dateBorrowed: new Date().toISOString(), dueDate, defaulted: false },
          },
        };
        const fundLedger = [{ id: uid('fl'), memberId, type: 'withdrawal', amount, date: new Date().toISOString() }, ...g.fundLedger];
        return { ...g, fundMembers, fundLedger };
      });

      let user = prev.user;
      let transactions = prev.transactions;
      if (memberId === 'me') {
        user = { ...user, balance: user.balance + amount };
        transactions = [{ id: uid('tx'), type: 'income', title: `Fund Withdrawal — ${group.name}`, amount, date: new Date().toISOString(), category: 'Fund' }, ...transactions];
      }
      return { ...prev, groups, user, transactions };
    });
    notify('Withdrawal approved. Repay before the due date to avoid a penalty.', 'success');
  }

  function fundRepay(groupId, memberId, amount) {
    setState((prev) => {
      const group = prev.groups.find((g) => g.id === groupId);
      if (!group) return prev;
      const fm = group.fundMembers[memberId];
      if (!fm || !fm.activeWithdrawal) { notify('Nothing to repay here.', 'error'); return prev; }
      if (memberId === 'me' && amount > prev.user.balance) { notify('Insufficient wallet balance.', 'error'); return prev; }
      if (amount <= 0) { notify('Enter an amount greater than zero.', 'error'); return prev; }

      const newRemaining = Math.max(0, fm.activeWithdrawal.remaining - amount);
      const fullyRepaid = newRemaining === 0;

      const groups = prev.groups.map((g) => {
        if (g.id !== groupId) return g;
        const fundMembers = {
          ...g.fundMembers,
          [memberId]: { ...fm, activeWithdrawal: fullyRepaid ? null : { ...fm.activeWithdrawal, remaining: newRemaining } },
        };
        const fundLedger = [{ id: uid('fl'), memberId, type: 'repayment', amount, date: new Date().toISOString() }, ...g.fundLedger];
        return { ...g, fundMembers, fundLedger };
      });

      let user = prev.user;
      let transactions = prev.transactions;
      if (memberId === 'me') {
        user = { ...user, balance: user.balance - amount };
        transactions = [{ id: uid('tx'), type: 'expense', title: `Fund Repayment — ${group.name}`, amount: -amount, date: new Date().toISOString(), category: 'Fund' }, ...transactions];
      }

      // lift the ban once fully repaid
      const friends = fullyRepaid ? prev.friends.map((f) => (f.id === memberId ? { ...f, bannedFromGroups: false } : f)) : prev.friends;
      const userOut = fullyRepaid && memberId === 'me' ? { ...user, bannedFromGroups: false } : user;

      return { ...prev, groups, user: userOut, transactions, friends };
    });
    notify('Repayment recorded.', 'success');
  }

  function applyDefaultSweep(prevState) {
    let changed = false;
    const groups = prevState.groups.map((g) => {
      if (!g.fundEnabled) return g;
      const fundMembers = { ...g.fundMembers };
      let groupChanged = false;
      const newLedgerEntries = [];
      Object.keys(fundMembers).forEach((memberId) => {
        const fm = fundMembers[memberId];
        if (fm.activeWithdrawal && !fm.activeWithdrawal.defaulted && new Date() > new Date(fm.activeWithdrawal.dueDate)) {
          const penalty = calcPenalty(fm.activeWithdrawal.amount);
          fundMembers[memberId] = {
            ...fm,
            activeWithdrawal: { ...fm.activeWithdrawal, defaulted: true, penaltyApplied: true, penaltyAmount: penalty, remaining: fm.activeWithdrawal.remaining + penalty },
          };
          newLedgerEntries.push({ id: uid('fl'), memberId, type: 'penalty', amount: penalty, date: new Date().toISOString() });
          groupChanged = true;
          changed = true;
        }
      });
      if (!groupChanged) return g;
      return { ...g, fundMembers, fundLedger: [...newLedgerEntries, ...g.fundLedger] };
    });
    if (!changed) return prevState;

    // ban any member that just defaulted, across friends & user
    const defaultedIds = new Set();
    groups.forEach((g) => {
      Object.entries(g.fundMembers).forEach(([id, fm]) => {
        if (fm.activeWithdrawal && fm.activeWithdrawal.defaulted) defaultedIds.add(id);
      });
    });
    const friends = prevState.friends.map((f) => (defaultedIds.has(f.id) ? { ...f, bannedFromGroups: true } : f));
    const user = defaultedIds.has('me') ? { ...prevState.user, bannedFromGroups: true } : prevState.user;

    return { ...prevState, groups, friends, user };
  }

  function isBanned(s, id) {
    if (id === 'me') return !!s.user.bannedFromGroups;
    const f = s.friends.find((fr) => fr.id === id);
    return f ? !!f.bannedFromGroups : false;
  }

  const value = useMemo(
    () => ({
      state,
      toast,
      addMoney,
      sendMoney,
      addFriend,
      createGroup,
      createSplit,
      settleSplit,
      enableFund,
      fundContribute,
      fundWithdraw,
      fundRepay,
      isBanned: (id) => isBanned(state, id),
    }),
    [state, toast]
  );

  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}

export function computePoolBalance(group) {
  return group.fundLedger.reduce((sum, e) => {
    if (e.type === 'contribution' || e.type === 'repayment') return sum + e.amount;
    if (e.type === 'withdrawal') return sum - e.amount;
    return sum;
  }, 0);
}

export function useApp() {
  const ctx = useContext(AppCtx);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
