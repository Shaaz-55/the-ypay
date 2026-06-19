import React, { useMemo, useState } from 'react';
import { DollarSign, ArrowUp, ArrowDown, Send, Plus, Undo2, ShoppingBag, UtensilsCrossed, ShoppingCart, Briefcase, ArrowLeftRight, PiggyBank } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatMoney, formatDate } from '../utils/helpers';
import { StatCard, TransactionRow, ProgressBar } from '../components/UI';
import { AddMoneyModal, SendMoneyModal } from './Wallet';
import { getSplitBalance } from './Split';

const categoryIcon = {
  Food: <UtensilsCrossed size={18} />,
  Shopping: <ShoppingBag size={18} />,
  Groceries: <ShoppingCart size={18} />,
  Income: <Briefcase size={18} />,
  Transfer: <ArrowLeftRight size={18} />,
  'Top-up': <DollarSign size={18} />,
  Fund: <PiggyBank size={18} />,
  Split: <ArrowLeftRight size={18} />,
};

export default function Dashboard() {
  const { state } = useApp();
  const [filter, setFilter] = useState('all');
  const [modal, setModal] = useState(null);

  const today = new Date();
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);

  const moneyIn = useMemo(() => state.transactions.filter((t) => t.amount > 0 && new Date(t.date) >= monthStart).reduce((s, t) => s + t.amount, 0), [state.transactions]);
  const moneyOut = useMemo(() => state.transactions.filter((t) => t.amount < 0 && new Date(t.date) >= monthStart).reduce((s, t) => s + Math.abs(t.amount), 0), [state.transactions]);

  const spendByCategory = useMemo(() => {
    const map = {};
    state.transactions.filter((t) => t.amount < 0 && new Date(t.date) >= monthStart).forEach((t) => {
      map[t.category] = (map[t.category] || 0) + Math.abs(t.amount);
    });
    return Object.entries(map).sort((a, b) => b[1] - a[1]).slice(0, 5);
  }, [state.transactions]);
  const maxSpend = spendByCategory.length ? spendByCategory[0][1] : 1;

  const splitBalance = getSplitBalance(state);

  const filtered = state.transactions.filter((t) => {
    if (filter === 'income') return t.amount > 0;
    if (filter === 'expenses') return t.amount < 0;
    return true;
  });

  return (
    <div>
      <div className="topbar">
        <div>
          <div className="greeting">Good {greetingTime()}, <em>{state.user.name.split(' ')[0]}</em></div>
          <div className="date-sub">{today.toLocaleDateString('en-IN', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' })}</div>
        </div>
        <div className="pill">1 USD ≈ ₹94.67</div>
      </div>

      <div className="grid-2" style={{ gridTemplateColumns: '1.1fr 0.9fr 0.9fr 0.9fr', marginBottom: 24 }}>
        <div className="cc">
          <div>
            <div className="cc-brand">ypay</div>
            <div className="cc-tier">PERSONAL WALLET</div>
          </div>
          <div className="cc-number">•••• •••• •••• {String(state.user.id).length > 4 ? '0000' : '4782'}</div>
          <div className="cc-meta">
            <div>CARD HOLDER<strong>{state.user.name.toUpperCase()}</strong></div>
            <div>BALANCE<strong>{formatMoney(state.user.balance)}</strong></div>
          </div>
        </div>
        <StatCard icon={<DollarSign size={18} />} iconBg="var(--gold-soft)" iconColor="var(--gold)" value={formatMoney(state.user.balance)} label="Net Balance" />
        <StatCard icon={<ArrowUp size={18} />} iconBg="var(--green-soft)" iconColor="var(--green)" value={formatMoney(moneyIn)} label="Money In (this month)" />
        <StatCard icon={<ArrowDown size={18} />} iconBg="var(--red-soft)" iconColor="var(--red)" value={formatMoney(moneyOut)} label="Money Out (this month)" />
      </div>

      <div className="grid-2" style={{ marginBottom: 24 }}>
        <div className="card">
          <div className="stat-label" style={{ marginBottom: 8 }}>Available Balance</div>
          <div className="stat-value" style={{ fontSize: 26 }}>{formatMoney(state.user.balance)}</div>
          <div className="muted" style={{ margin: '6px 0 12px' }}>Updated just now</div>
          <ProgressBar value={state.user.balance} max={Math.max(state.user.balance, 100000)} color="var(--gold)" />
        </div>
        <div className="card">
          <div className="stat-label" style={{ marginBottom: 8 }}>Split Balance</div>
          <div className="stat-value" style={{ fontSize: 26, color: splitBalance < 0 ? 'var(--red)' : 'var(--green)' }}>{formatMoney(splitBalance)}</div>
          <div className="muted" style={{ margin: '6px 0 12px' }}>{splitBalance < 0 ? 'You owe others' : splitBalance > 0 ? 'You are owed' : 'All settled up'}</div>
          <ProgressBar value={Math.abs(splitBalance)} max={Math.max(Math.abs(splitBalance), 5000)} color={splitBalance < 0 ? 'var(--red)' : 'var(--green)'} />
        </div>
      </div>

      <div className="grid-2" style={{ gridTemplateColumns: '3fr 12fr' }}>
        <div>
          <div className="grid-3" style={{ gridTemplateColumns: '1fr', marginBottom: 24 }}>
            <button className="btn btn-gold" onClick={() => setModal('add')}><Plus size={16} /> Add Money</button>
            <button className="btn" onClick={() => setModal('send')}><Send size={16} /> Send</button>
            <button className="btn btn-ghost" disabled><Undo2 size={16} /> Request</button>
          </div>

          <div className="card">
            <h4 className="muted" style={{ textTransform: 'uppercase', fontSize: 11, letterSpacing: 1, marginBottom: 14 }}>Spend this month</h4>
            {spendByCategory.length === 0 && <p className="muted">No spending yet this month.</p>}
            {spendByCategory.map(([cat, amt]) => (
              <div key={cat} style={{ marginBottom: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 6 }}>
                  <span>{cat}</span><span>{formatMoney(amt)}</span>
                </div>
                <ProgressBar value={amt} max={maxSpend} color="var(--gold)" />
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="page-head" style={{ marginBottom: 12 }}>
            <h3 className="section-title" style={{ margin: 0 }}>Recent Transactions</h3>
            <div className="tab-group">
              {['all', 'income', 'expenses'].map((f) => (
                <div key={f} className={`tab${filter === f ? ' active' : ''}`} onClick={() => setFilter(f)}>{f[0].toUpperCase() + f.slice(1)}</div>
              ))}
            </div>
          </div>
          {filtered.slice(0, 8).map((t) => (
            <TransactionRow key={t.id} icon={categoryIcon[t.category] || <DollarSign size={18} />} title={t.title} sub={`${formatDate(t.date)} · ${t.category}`} amount={t.amount} />
          ))}
          {filtered.length === 0 && <p className="muted">No transactions yet.</p>}
        </div>
      </div>

      {modal === 'add' && <AddMoneyModal onClose={() => setModal(null)} />}
      {modal === 'send' && <SendMoneyModal onClose={() => setModal(null)} />}
    </div>
  );
}

function greetingTime() {
  const h = new Date().getHours();
  if (h < 12) return 'morning';
  if (h < 17) return 'afternoon';
  return 'evening';
}
