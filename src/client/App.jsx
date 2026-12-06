import React, { useEffect } from 'react';
import './styles.css';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import Navbar from './components/Navbar.jsx';
import { ROUTES, homePath } from './routes.js';
import { matchRoute, navigate, usePath } from './router.js';

export default function App() {
  return (
    <AuthProvider>
      <Shell />
    </AuthProvider>
  );
}

function Shell() {
  const { loading, error, roles, hasRole } = useAuth();
  const path = usePath();
  const match = matchRoute(ROUTES, path);

  // An unknown address goes to the user's home screen
  useEffect(() => {
    if (!loading && !error && !match) navigate(homePath(roles));
  }, [loading, error, match, roles]);

  if (loading) return <main className="irmp-shell"><p className="muted">Loading…</p></main>;
  if (error) {
    return (
      <main className="irmp-shell">
        <p className="alert alert-error">Could not load your profile: {error.message}</p>
      </main>
    );
  }

  return (
    <>
      <Navbar path={path} />
      <main className="irmp-shell">{match && <Screen route={match.route} params={match.params} allowed={hasRole(match.route.role)} />}</main>
    </>
  );
}

function Screen({ route, params, allowed }) {
  if (!allowed) return <p className="alert alert-error">You don't have access to this screen.</p>;
  if (!route.page) {
    return (
      <>
        <h1>{route.title}</h1>
        <p className="muted">This screen is not built yet.</p>
      </>
    );
  }
  const Page = route.page;
  return <Page params={params} />;
}
