import React, { useState } from 'react';
import { Search, DollarSign, UtensilsCrossed, ShoppingBag, ShoppingCart, Briefcase, ArrowLeftRight, PiggyBank } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatMoney, formatDate } from '../utils/helpers';
import { TransactionRow, EmptyState } from '../components/UI';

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

export default function Transactions() {
  const { state } = useApp();
  const [q, setQ] = useState('');

  const filtered = state.transactions.filter((t) => t.title.toLowerCase().includes(q.toLowerCase()) || t.category.toLowerCase().includes(q.toLowerCase()));

  return (
    <div>
      <div className="page-head">
        <h1>Transactions</h1>
        <div className="field" style={{ margin: 0, width: 280, position: 'relative' }}>
          <Search size={15} style={{ position: 'absolute', left: 14, top: 13, color: 'var(--text-faint)' }} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search transactions..." style={{ paddingLeft: 38 }} />
        </div>
      </div>

      <div className="card">
        {filtered.length === 0 && <EmptyState>No transactions match your search.</EmptyState>}
        {filtered.map((t) => (
          <TransactionRow key={t.id} icon={categoryIcon[t.category] || <DollarSign size={18} />} title={t.title} sub={`${formatDate(t.date)} · ${t.category}`} amount={t.amount} />
        ))}
      </div>
    </div>
  );
}
