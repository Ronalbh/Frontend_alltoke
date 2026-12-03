import { createContext, useContext, useState } from 'react';
import { API } from './api/api';

const AuthCtx = createContext(null);
export const useAuth = () => useContext(AuthCtx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => JSON.parse(sessionStorage.getItem('altoke_user') || 'null'));
  const login = async (username, password) => {
    const { usuario } = await API.login(username, password);
    sessionStorage.setItem('altoke_user', JSON.stringify(usuario));
    setUser(usuario);
  };
  const logout = () => { sessionStorage.removeItem('altoke_user'); setUser(null); };
  return <AuthCtx.Provider value={{ user, login, logout }}>{children}</AuthCtx.Provider>;
}
