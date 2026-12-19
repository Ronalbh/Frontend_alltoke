import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { API, isDemoMode, normalizeUser } from './api/api';

const AuthCtx = createContext(null);
export const useAuth = () => useContext(AuthCtx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem('altoke_user') || 'null');
    } catch {
      return null;
    }
  });
  const [ready, setReady] = useState(() => !localStorage.getItem('token') && !isDemoMode());
  const [syncing, setSyncing] = useState(false);

  const logout = useCallback(() => {
    API.logout();
    setUser(null);
    setReady(true);
  }, []);

  const syncData = useCallback(async () => {
    setSyncing(true);
    try {
      await API.sync();
    } finally {
      setSyncing(false);
    }
  }, []);

  useEffect(() => {
    const onUnauth = () => {
      setUser(null);
      setReady(true);
    };
    window.addEventListener('altoke:unauthorized', onUnauth);
    return () => window.removeEventListener('altoke:unauthorized', onUnauth);
  }, []);

  useEffect(() => {
    let active = true;

    if (isDemoMode()) {
      API.sync()
        .then(() => {
          if (!active) return;
          const saved = JSON.parse(sessionStorage.getItem('altoke_user') || 'null');
          if (saved) setUser(saved);
          else logout();
        })
        .finally(() => {
          if (active) setReady(true);
        });
      return () => { active = false; };
    }

    const token = localStorage.getItem('token');
    if (!token) {
      sessionStorage.removeItem('altoke_user');
      setUser(null);
      setReady(true);
      return;
    }

    (async () => {
      try {
        await API.sync();
        const me = await API.me();
        if (!active) return;
        const normalized = normalizeUser(me);
        sessionStorage.setItem('altoke_user', JSON.stringify(normalized));
        setUser(normalized);
      } catch {
        if (!active) return;
        API.logout();
        setUser(null);
      } finally {
        if (active) setReady(true);
      }
    })();

    return () => {
      active = false;
    };
  }, [logout]);

  const login = async (username, password) => {
    const { usuario } = await API.login(username, password);
    const normalized = normalizeUser(usuario);
    sessionStorage.setItem('altoke_user', JSON.stringify(normalized));
    setUser(normalized);
    setReady(true);
  };

  const loginDemo = (username) => {
    const { usuario } = API.loginDemo(username);
    sessionStorage.setItem('altoke_user', JSON.stringify(usuario));
    setUser(usuario);
    setReady(true);
  };

  return (
    <AuthCtx.Provider value={{ user, ready, syncing, demo: isDemoMode(), syncData, login, loginDemo, logout }}>
      {children}
    </AuthCtx.Provider>
  );
}
