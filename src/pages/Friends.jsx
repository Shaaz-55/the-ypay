import React, { useState } from 'react';
import { UserPlus, Ban, CheckCircle2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Modal } from '../components/UI';

function AddFriendModal({ onClose }) {
  const { addFriend } = useApp();
  const [name, setName] = useState('');
  function submit(e) {
    e.preventDefault();
    addFriend(name);
    onClose();
  }
  return (
    <Modal title="Add Friend" onClose={onClose}>
      <form onSubmit={submit}>
        <div className="field">
          <label>Name</label>
          <input value={name} onChange={(e) => setName(e.target.value)} required autoFocus placeholder="e.g. Aditi Rao" />
        </div>
        <button className="btn btn-gold btn-block" type="submit">Add Friend</button>
      </form>
    </Modal>
  );
}

export default function Friends() {
  const { state } = useApp();
  const [showModal, setShowModal] = useState(false);

  return (
    <div>
      <div className="page-head">
        <h1>Friends</h1>
        <button className="btn btn-gold" onClick={() => setShowModal(true)}><UserPlus size={16} /> Add Friend</button>
      </div>

      <div className="card">
        {state.friends.map((f) => (
          <div className="list-card" key={f.id}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div className="avatar">{f.name.split(' ').map((p) => p[0]).slice(0, 2).join('')}</div>
              <div>
                <div style={{ fontWeight: 600 }}>{f.name}</div>
                {f.bannedFromGroups && <div className="muted" style={{ color: 'var(--red)', marginTop: 2 }}>Banned from new groups — unpaid fund default</div>}
              </div>
            </div>
            {f.bannedFromGroups ? (
              <span className="badge badge-banned"><Ban size={12} /> Banned</span>
            ) : (
              <span className="badge badge-clear"><CheckCircle2 size={12} /> Good standing</span>
            )}
          </div>
        ))}
      </div>

      {showModal && <AddFriendModal onClose={() => setShowModal(false)} />}
    </div>
  );
}
