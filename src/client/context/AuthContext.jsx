import React, { createContext, useContext, useEffect, useState } from 'react';
import { getMe } from '../api/irmp.js';

// Who is signed in and which IRMP roles they have, from GET /irmp/me.
// Hiding screens by role is for convenience only: ACLs and IssueActions enforce access.
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [state, setState] = useState({ user: null, loading: true, error: null });

  useEffect(() => {
    getMe()
      .then((user) => setState({ user, loading: false, error: null }))
      .catch((error) => setState({ user: null, loading: false, error }));
  }, []);

  const roles = state.user?.roles ?? [];
  const hasRole = (role) => !role || roles.includes(role);

  return <AuthContext.Provider value={{ ...state, roles, hasRole }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
