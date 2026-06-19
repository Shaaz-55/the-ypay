import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, PiggyBank } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { EnableFundModal, FundOverview, nameOf } from '../components/FundComponents';
import { useState } from 'react';

export default function GroupDetail() {
  const { groupId } = useParams();
  const { state } = useApp();
  const [showEnable, setShowEnable] = useState(false);
  const group = state.groups.find((g) => g.id === groupId);

  if (!group) return <div className="card">Group not found. <Link to="/groups">Back to groups</Link></div>;

  return (
    <div>
      <Link to="/groups" className="muted" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginBottom: 14, textDecoration: 'none' }}>
        <ArrowLeft size={14} /> Back to groups
      </Link>

      <div className="page-head">
        <h1>{group.name}</h1>
        {!group.fundEnabled && (
          <button className="btn btn-gold" onClick={() => setShowEnable(true)}><PiggyBank size={16} /> Enable Group Fund</button>
        )}
      </div>

      <div className="card">
        <h3 className="section-title">Members</h3>
        {group.memberIds.map((id) => (
          <div className="list-card" key={id}>
            <span>{nameOf(state, id)}</span>
          </div>
        ))}
      </div>

      <FundOverview group={group} />

      {showEnable && <EnableFundModal group={group} onClose={() => setShowEnable(false)} />}
    </div>
  );
}
