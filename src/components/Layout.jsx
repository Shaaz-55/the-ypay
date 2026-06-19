import React from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import {
  LayoutGrid, Wallet, SplitSquareHorizontal, History, Users, UsersRound, Settings as SettingsIcon,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Toast } from './UI';
import { DEVELOPER_NAME, DEVELOPER_EMAIL, DIGITAL_HEROES_URL } from '../config';

const mainLinks = [
  { to: '/', label: 'Dashboard', icon: LayoutGrid, end: true },
  { to: '/wallet', label: 'Wallet', icon: Wallet },
  { to: '/split', label: 'Split', icon: SplitSquareHorizontal },
  { to: '/transactions', label: 'Transactions', icon: History },
];

const socialLinks = [
  { to: '/friends', label: 'Friends', icon: Users },
  { to: '/groups', label: 'Groups & Funds', icon: UsersRound },
];

export default function Layout() {
  const { state } = useApp();

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">ypay</div>

        <div className="nav-section-label">Main</div>
        {mainLinks.map((l) => (
          <NavLink key={l.to} to={l.to} end={l.end} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
            <l.icon size={18} /> {l.label}
          </NavLink>
        ))}

        <div className="nav-section-label">Social</div>
        {socialLinks.map((l) => (
          <NavLink key={l.to} to={l.to} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
            <l.icon size={18} /> {l.label}
          </NavLink>
        ))}

        <div className="nav-section-label">&nbsp;</div>
        <NavLink to="/settings" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
          <SettingsIcon size={18} /> Settings
        </NavLink>

        <div className="sidebar-footer">
          <div className="avatar">{state.user.name.split(' ').map((p) => p[0]).slice(0, 2).join('')}</div>
          <div>
            <div className="name">{state.user.name}</div>
            <div className="sub">{state.user.bannedFromGroups ? 'Banned · fund default' : 'Personal Wallet'}</div>
          </div>
        </div>
      </aside>

      <main className="main">
        <Outlet />

        <div className="footer-credit">
          <div className="dev-info">
            Built by <strong>{DEVELOPER_NAME}</strong> · <a href={`mailto:${DEVELOPER_EMAIL}`}>{DEVELOPER_EMAIL}</a>
          </div>
          <a className="dh-btn" href={DIGITAL_HEROES_URL} target="_blank" rel="noopener noreferrer">
            Built for Digital Heroes
          </a>
        </div>
      </main>
      <Toast />
    </div>
  );
}
