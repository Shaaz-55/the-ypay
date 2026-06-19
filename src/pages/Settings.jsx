import React from 'react';
import { useApp } from '../context/AppContext';
import { DEVELOPER_NAME, DEVELOPER_EMAIL, DIGITAL_HEROES_URL } from '../config';
import { formatMoney } from '../utils/helpers';

export default function Settings() {
  const { state } = useApp();

  return (
    <div>
      <div className="page-head"><h1>Settings</h1></div>

      <div className="grid-2">
        <div className="card">
          <h3 className="section-title">Profile</h3>
          <div className="field"><label>Name</label><input value={state.user.name} readOnly /></div>
          <div className="field"><label>Email</label><input value={state.user.email} readOnly /></div>
          <div className="field"><label>Wallet balance</label><input value={formatMoney(state.user.balance)} readOnly /></div>
        </div>

        <div className="card">
          <h3 className="section-title">About this build</h3>
          <p className="muted" style={{ lineHeight: 1.7 }}>
            ypay is a wallet, bill-splitting and group-fund manager. Group funds let members pool a monthly
            contribution, borrow up to a set cap, and must repay within the deadline — a 20% penalty applies
            on default, plus a ban from joining other groups until the debt is cleared.
          </p>
          <div className="field" style={{ marginTop: 18 }}>
            <label>Developer</label>
            <input value={DEVELOPER_NAME} readOnly />
          </div>
          <div className="field">
            <label>Contact</label>
            <input value={DEVELOPER_EMAIL} readOnly />
          </div>
          <a className="dh-btn" href={DIGITAL_HEROES_URL} target="_blank" rel="noopener noreferrer" style={{ marginTop: 6 }}>
            Built for Digital Heroes
          </a>
        </div>
      </div>
    </div>
  );
}
