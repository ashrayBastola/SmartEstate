import React, { createContext, useContext, useEffect, useState } from 'react';
import { setOnExpired } from '../services/api';
import * as auth from '../services/auth';
import { clearTokens, getToken, saveTokens } from '../services/tokens';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setOnExpired(() => setUser(null));
    (async () => {
      try {
        if (await getToken('refresh')) setUser(await auth.fetchMe());
      } catch {
        // Stay signed out; tokens are kept if the server was only unreachable.
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const signIn = async (session) => { await saveTokens(session); setUser(session.user); };
  const signOut = async () => {
    try { await auth.logout(); } catch {}
    await clearTokens();
    setUser(null);
  };

  return <AuthContext.Provider value={{ user, loading, signIn, signOut, updateUser: setUser }}>{children}</AuthContext.Provider>;
}
