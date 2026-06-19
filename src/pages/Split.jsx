import React, { useState } from 'react';
import { Plus, Check } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatMoney, formatDate } from '../utils/helpers';
import { Modal, EmptyState } from '../components/UI';
import { nameOf } from '../components/FundComponents';

export function getSplitBalance(state) {
  let net = 0;
  state.groups.forEach((g) => {
    g.splits.forEach((s) => {
      if (s.paidBy === 'me') {
        g.memberIds.forEach((m) => {
          if (m !== 'me' && !s.settled[m]) net += s.shares[m] || 0;
        });
      } else if (!s.settled['me']) {
        net -= s.shares['me'] || 0;
      }
    });
  });
  return net;
}

function CreateSplitModal({ onClose }) {
  const { state, createSplit } = useApp();
  const groupsWithMembers = state.groups;
  const [groupId, setGroupId] = useState(groupsWithMembers[0]?.id || '');
  const [title, setTitle] = useState('');
  const [totalAmount, setTotalAmount] = useState(1000);
  const [paidBy, setPaidBy] = useState('me');
  const group = groupsWithMembers.find((g) => g.id === groupId);
  const [memberIds, setMemberIds] = useState(group ? group.memberIds : []);

  function pickGroup(id) {
    setGroupId(id);
    const g = groupsWithMembers.find((x) => x.id === id);
    setMemberIds(g.memberIds);
    setPaidBy('me');
  }

  function toggleMember(id) {
    setMemberIds((prev) => (prev.includes(id) ? prev.filter((m) => m !== id) : [...prev, id]));
  }

  function submit(e) {
    e.preventDefault();
    if (memberIds.length < 2) return;
    createSplit(groupId, { title, totalAmount: Number(totalAmount), paidBy, memberIds });
    onClose();
  }

  if (!group) return (
    <Modal title="Create a Split" onClose={onClose}>
      <EmptyState>Create a group first under "Groups & Funds".</EmptyState>
    </Modal>
  );

  return (
    <Modal title="Create a Split" onClose={onClose} width={480}>
      <form onSubmit={submit}>
        <div className="field">
          <label>Group</label>
          <select value={groupId} onChange={(e) => pickGroup(e.target.value)}>
            {groupsWithMembers.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
          </select>
        </div>
        <div className="field">
          <label>What's this for?</label>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Dinner at Toit" required />
        </div>
        <div className="field">
          <label>Total amount</label>
          <input type="number" min="1" value={totalAmount} onChange={(e) => setTotalAmount(e.target.value)} required />
        </div>
        <div className="field">
          <label>Paid by</label>
          <select value={paidBy} onChange={(e) => setPaidBy(e.target.value)}>
            {group.memberIds.map((id) => <option key={id} value={id}>{nameOf(state, id)}</option>)}
          </select>
        </div>
        <div className="field">
          <label>Split between</label>
          {group.memberIds.map((id) => (
            <div className="checkbox-row" key={id}>
              <input type="checkbox" checked={memberIds.includes(id)} onChange={() => toggleMember(id)} id={`m-${id}`} />
              <label htmlFor={`m-${id}`} style={{ margin: 0 }}>{nameOf(state, id)}</label>
            </div>
          ))}
        </div>
        <button className="btn btn-gold btn-block" type="submit" disabled={memberIds.length < 2}>Create Split</button>
      </form>
    </Modal>
  );
}

export default function Split() {
  const { state, settleSplit } = useApp();
  const [showModal, setShowModal] = useState(false);

  const allSplits = state.groups.flatMap((g) => g.splits.map((s) => ({ ...s, groupName: g.name, groupId: g.id })))
    .sort((a, b) => new Date(b.date) - new Date(a.date));

  return (
    <div>
      <div className="page-head">
        <h1>Split</h1>
        <button className="btn btn-gold" onClick={() => setShowModal(true)}><Plus size={16} /> New Split</button>
      </div>

      {allSplits.length === 0 && (
        <div className="card"><EmptyState>No splits yet. Create one to divide a bill with your group.</EmptyState></div>
      )}

      {allSplits.map((s) => (
        <div className="card" key={s.id} style={{ marginBottom: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <div style={{ fontWeight: 700, fontSize: 16 }}>{s.title}</div>
              <div className="muted">{s.groupName} · {formatDate(s.date)} · paid by {nameOf(state, s.paidBy)}</div>
            </div>
            <div style={{ fontWeight: 700, fontSize: 18 }}>{formatMoney(s.totalAmount)}</div>
          </div>
          <div style={{ marginTop: 14 }}>
            {Object.entries(s.shares).map(([id, amt]) => (
              <div className="list-card" key={id} style={{ padding: '10px 0' }}>
                <span>{nameOf(state, id)}</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ color: s.settled[id] ? 'var(--green)' : 'var(--red)' }}>{formatMoney(amt)}</span>
                  {s.settled[id] ? (
                    <span className="badge badge-clear"><Check size={12} /> Settled</span>
                  ) : (
                    id === 'me' && <button className="btn btn-sm" onClick={() => settleSplit(s.groupId, s.id, id)}>Mark settled</button>
                  )}
                  {!s.settled[id] && id !== 'me' && <span className="badge badge-active">Pending</span>}
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}

      {showModal && <CreateSplitModal onClose={() => setShowModal(false)} />}
    </div>
  );
}
