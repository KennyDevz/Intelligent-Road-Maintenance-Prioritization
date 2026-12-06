import React from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { ROUTES } from '../routes.js';

// Tabs for the screens this user's roles allow, and who is signed in
export default function Navbar({ path }) {
  const { user, hasRole } = useAuth();
  const tabs = ROUTES.filter((r) => r.tab && hasRole(r.role));

  return (
    <header className="navbar">
      <span className="brand">IRMP</span>
      <nav>
        {tabs.map((tab) => (
          <a
            key={tab.path}
            href={`#${tab.path}`}
            className={path === tab.path || path.startsWith(`${tab.path}/`) ? 'active' : undefined}
          >
            {tab.tab}
          </a>
        ))}
      </nav>
      <span className="user">{user?.name}</span>
    </header>
  );
}
