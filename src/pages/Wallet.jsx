import React, { useState } from 'react';
import { Plus, Send, DollarSign, ArrowLeftRight, UtensilsCrossed, ShoppingBag, ShoppingCart, Briefcase, PiggyBank } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatMoney, formatDate } from '../utils/helpers';
import { Modal, TransactionRow } from '../components/UI';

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

export function AddMoneyModal({ onClose }) {
  const { addMoney } = useApp();
  const [amount, setAmount] = useState(5000);

  function submit(e) {
    e.preventDefault();
    addMoney(Number(amount));
    onClose();
  }

  return (
    <Modal title="Add Money" onClose={onClose}>
      <form onSubmit={submit}>
        <div className="field">
          <label>Amount</label>
          <input type="number" min="1" value={amount} onChange={(e) => setAmount(e.target.value)} required autoFocus />
        </div>
        <button className="btn btn-gold btn-block" type="submit">Add {formatMoney(amount)}</button>
      </form>
    </Modal>
  );
}

export function SendMoneyModal({ onClose }) {
  const { sendMoney, state } = useApp();
  const [friendId, setFriendId] = useState(state.friends[0]?.id || '');
  const [amount, setAmount] = useState(500);
  const [note, setNote] = useState('');

  function submit(e) {
    e.preventDefault();
    sendMoney(friendId, Number(amount), note);
    onClose();
  }

  return (
    <Modal title="Send Money" onClose={onClose}>
      <form onSubmit={submit}>
        <div className="field">
          <label>To</label>
          <select value={friendId} onChange={(e) => setFriendId(e.target.value)} required>
            {state.friends.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
          </select>
        </div>
        <div className="field">
          <label>Amount</label>
          <input type="number" min="1" max={state.user.balance} value={amount} onChange={(e) => setAmount(e.target.value)} required />
        </div>
        <div className="field">
          <label>Note (optional)</label>
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. lunch split" />
        </div>
        <p className="muted" style={{ marginBottom: 16 }}>Wallet balance: {formatMoney(state.user.balance)}</p>
        <button className="btn btn-gold btn-block" type="submit" disabled={amount > state.user.balance}>Send {formatMoney(amount)}</button>
      </form>
    </Modal>
  );
}

export default function Wallet() {
  const { state } = useApp();
  const [modal, setModal] = useState(null);

  return (
    <div>
      <div className="page-head">
        <h1>Wallet</h1>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn" onClick={() => setModal('send')}><Send size={16} /> Send</button>
          <button className="btn btn-gold" onClick={() => setModal('add')}><Plus size={16} /> Add Money</button>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 24 }}>
        <div className="stat-label">Available Balance</div>
        <div className="stat-value" style={{ fontSize: 34, marginTop: 8 }}>{formatMoney(state.user.balance)}</div>
      </div>

      <div className="card">
        <h3 className="section-title">All Transactions</h3>
        {state.transactions.map((t) => (
          <TransactionRow key={t.id} icon={categoryIcon[t.category] || <DollarSign size={18} />} title={t.title} sub={`${formatDate(t.date)} · ${t.category}`} amount={t.amount} />
        ))}
      </div>

      {modal === 'add' && <AddMoneyModal onClose={() => setModal(null)} />}
      {modal === 'send' && <SendMoneyModal onClose={() => setModal(null)} />}
    </div>
  );
}
