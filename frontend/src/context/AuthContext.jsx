import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import authService from '../services/authService';
import { refreshSession, setAccessToken, setSessionExpiredHandler } from '../services/api';
import useToast from '../hooks/useToast';

export const AuthContext = createContext(null);

/**
 * Quan ly trang thai dang nhap.
 * Khi tai trang: goi /auth/refresh (dung cookie HttpOnly) de khoi phuc phien neu con han.
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [initializing, setInitializing] = useState(true);
  const navigate = useNavigate();
  const toast = useToast();

  const applyAuth = useCallback((data) => {
    setAccessToken(data.accessToken);
    setUser(data.user);
    return data.user;
  }, []);

  const clearAuth = useCallback(() => {
    setAccessToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    let cancelled = false;
    refreshSession()
      .then((data) => { if (!cancelled) setUser(data.user); })
      .catch(() => { if (!cancelled) clearAuth(); })
      .finally(() => { if (!cancelled) setInitializing(false); });
    return () => { cancelled = true; };
  }, [clearAuth]);

  useEffect(() => {
    setSessionExpiredHandler((message) => {
      clearAuth();
      toast.warning(message || 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại');
      navigate('/login', { replace: true });
    });
  }, [clearAuth, navigate, toast]);

  const login = useCallback(async (email, password) => applyAuth(await authService.login(email, password)), [applyAuth]);
  const register = useCallback(async (data) => applyAuth(await authService.register(data)), [applyAuth]);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch {
      // Van dang xuat phia client neu goi API that bai
    }
    clearAuth();
  }, [clearAuth]);

  const value = useMemo(() => ({
    user,
    initializing,
    isAuthenticated: !!user,
    isAdmin: user?.role === 'ADMIN',
    isCustomer: user?.role === 'CUSTOMER',
    login,
    register,
    logout,
    setUser,
  }), [user, initializing, login, register, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
