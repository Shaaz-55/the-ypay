import React, { useState } from 'react';
import { Plus, Users, ChevronRight, Ban } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApp, computePoolBalance } from '../context/AppContext';
import { formatMoney } from '../utils/helpers';
import { Modal, EmptyState } from '../components/UI';

function CreateGroupModal({ onClose }) {
  const { state, createGroup, isBanned } = useApp();
  const [name, setName] = useState('');
  const [memberIds, setMemberIds] = useState([]);

  function toggle(id) {
    if (isBanned(id)) return;
    setMemberIds((prev) => (prev.includes(id) ? prev.filter((m) => m !== id) : [...prev, id]));
  }

  function submit(e) {
    e.preventDefault();
    const ok = createGroup(name, memberIds);
    if (ok) onClose();
  }

  return (
    <Modal title="Create Group" onClose={onClose}>
      <form onSubmit={submit}>
        <div className="field">
          <label>Group name</label>
          <input value={name} onChange={(e) => setName(e.target.value)} required autoFocus placeholder="e.g. Flatmates" />
        </div>
        <div className="field">
          <label>Members</label>
          {state.friends.map((f) => (
            <div className="checkbox-row" key={f.id} style={{ opacity: isBanned(f.id) ? 0.5 : 1 }}>
              <input type="checkbox" checked={memberIds.includes(f.id)} onChange={() => toggle(f.id)} disabled={isBanned(f.id)} id={`gm-${f.id}`} />
              <label htmlFor={`gm-${f.id}`} style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 6 }}>
                {f.name} {isBanned(f.id) && <span className="badge badge-banned"><Ban size={11} /> Banned</span>}
              </label>
            </div>
          ))}
        </div>
        <button className="btn btn-gold btn-block" type="submit" disabled={!name || memberIds.length === 0}>Create Group</button>
      </form>
    </Modal>
  );
}

export default function Groups() {
  const { state } = useApp();
  const [showModal, setShowModal] = useState(false);

  return (
    <div>
      <div className="page-head">
        <h1>Groups & Funds</h1>
        <button className="btn btn-gold" onClick={() => setShowModal(true)}><Plus size={16} /> Create Group</button>
      </div>

      {state.groups.length === 0 && <div className="card"><EmptyState>No groups yet.</EmptyState></div>}

      <div className="grid-2">
        {state.groups.map((g) => (
          <Link to={`/groups/${g.id}`} key={g.id} style={{ textDecoration: 'none', color: 'inherit' }}>
            <div className="card" style={{ cursor: 'pointer' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div className="stat-icon" style={{ background: 'var(--gold-soft)', color: 'var(--gold)' }}><Users size={18} /></div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 16 }}>{g.name}</div>
                    <div className="muted">{g.memberIds.length} members</div>
                  </div>
                </div>
                <ChevronRight size={18} color="var(--text-faint)" />
              </div>
              {g.fundEnabled ? (
                <div className="badge badge-clear" style={{ marginTop: 16 }}>Fund active · pool {formatMoney(computePoolBalance(g))}</div>
              ) : (
                <div className="muted" style={{ marginTop: 16 }}>No fund set up</div>
              )}
            </div>
          </Link>
        ))}
      </div>

      {showModal && <CreateGroupModal onClose={() => setShowModal(false)} />}
    </div>
  );
}
