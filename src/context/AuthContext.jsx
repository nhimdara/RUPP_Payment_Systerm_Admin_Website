import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi } from '../api/services';
import { clearStoredAuth, getStoredTokens, getStoredUser, setStoredAuth } from '../api/client';

const AuthContext = createContext(null);

const ALLOWED_PORTAL_ROLES = ['ROLE_ADMIN', 'ROLE_FINANCE_STAFF'];

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => getStoredUser());
  const [loading, setLoading] = useState(() => Boolean(getStoredTokens().accessToken));

  const logout = useCallback(() => {
    clearStoredAuth();
    setUser(null);
  }, []);

  useEffect(() => {
    const { accessToken } = getStoredTokens();
    if (!accessToken) {
      setLoading(false);
      return;
    }

    authApi
      .me()
      .then((me) => {
        if (me && ALLOWED_PORTAL_ROLES.includes(me.role)) {
          setUser(me);
          setStoredAuth({ user: me });
        } else {
          logout();
        }
      })
      .catch(() => {
        logout();
      })
      .finally(() => setLoading(false));
  }, [logout]);

  const login = useCallback(async (usernameOrEmail, password) => {
    const data = await authApi.login(usernameOrEmail, password);
    const loggedInUser = data?.user;
    if (!loggedInUser || !ALLOWED_PORTAL_ROLES.includes(loggedInUser.role)) {
      throw new Error('Access denied. Only Admin and Finance Staff accounts can sign in to this portal.');
    }
    setStoredAuth({
      accessToken: data.accessToken,
      refreshToken: data.refreshToken,
      user: loggedInUser,
    });
    setUser(loggedInUser);
    return loggedInUser;
  }, []);

  const isAdmin = user?.role === 'ROLE_ADMIN';
  const isFinance = user?.role === 'ROLE_FINANCE_STAFF';

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, isAdmin, isFinance }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
