import React from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { ROUTES } from '../routes.js';

// Tabs for the screens this user's roles allow, and who is signed in
export default function Navbar({ path }) {
  const { user, hasRole } = useAuth();
  const tabs = ROUTES.filter((r) => r.tab && hasRole(r.role));

  return (
    <header className="navbar topbar">
      <div className="topbar-inner">
        <div className="brand-row">
          <div className="brand-title">
            <span className="brand-badge">IRMP</span>
            <span className="brand-name">Infrastructure &amp; Road Maintenance Portal</span>
            <span className="brand-sub">Field Scratchpad</span>
          </div>
          <span className="user-pill">
            <span className="user-dot" />
            {user?.name}
          </span>
        </div>
        <nav className="nav-tabs">
          {tabs.map((tab) => (
            <a
              key={tab.path}
              href={`#${tab.path}`}
              className={`nav-tab${path === tab.path || path.startsWith(`${tab.path}/`) ? ' active' : ''}`}
            >
              {tab.tab}
            </a>
          ))}
        </nav>
      </div>
    </header>
  );
}
