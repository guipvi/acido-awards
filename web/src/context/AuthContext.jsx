import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { api } from '../api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [config, setConfig] = useState(null);
  const [user, setUser] = useState(null);
  const [homeRoute, setHomeRoute] = useState('/');
  const [loading, setLoading] = useState(true);
  const offsetRef = useRef(0);
  const receivedAtRef = useRef(Date.now());

  const syncClock = useCallback((nowIso) => {
    if (!nowIso) return;
    offsetRef.current = new Date(nowIso).getTime() - Date.now();
    receivedAtRef.current = Date.now();
  }, []);

  const loadConfig = useCallback(async () => {
    const c = await api('/config');
    setConfig(c);
    syncClock(c.now);
    return c;
  }, [syncClock]);

  const refreshMe = useCallback(async () => {
    try {
      const me = await api('/me');
      setUser(me.user);
      setHomeRoute(me.homeRoute);
      syncClock(me.now);
      return me;
    } catch (err) {
      if (err.status === 401) {
        setUser(null);
        setHomeRoute('/');
        return null;
      }
      throw err;
    }
  }, [syncClock]);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        await Promise.all([loadConfig(), refreshMe()]);
      } catch {
        /* mantém tela de carregamento/erro básica */
      } finally {
        if (alive) setLoading(false);
      }
    })();
    const id = setInterval(() => {
      loadConfig().catch(() => {});
    }, 12000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [loadConfig, refreshMe]);

  const applyAuth = useCallback(
    async (res) => {
      setUser(res.user);
      setHomeRoute(res.redirect || '/');
      syncClock(res.now);
      try {
        await loadConfig();
      } catch {
        /* ignore */
      }
      return res.redirect || '/';
    },
    [loadConfig, syncClock]
  );

  const logout = useCallback(async () => {
    try {
      await api('/auth/logout', { method: 'POST' });
    } catch {
      /* ignore */
    }
    setUser(null);
    setHomeRoute('/');
    try {
      await loadConfig();
    } catch {
      /* ignore */
    }
  }, [loadConfig]);

  const refreshAll = useCallback(async () => {
    const c = await loadConfig();
    await refreshMe();
    return c;
  }, [loadConfig, refreshMe]);

  const getServerNow = useCallback(() => new Date(Date.now() + offsetRef.current), []);

  const value = {
    config,
    user,
    homeRoute,
    loading,
    loadConfig,
    refreshMe,
    refreshAll,
    applyAuth,
    logout,
    getServerNow,
    syncClock,
    setUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth fora do AuthProvider');
  return ctx;
}

export function useServerNow(intervalMs = 1000) {
  const { getServerNow, config } = useAuth();
  const [now, setNow] = useState(() => getServerNow());
  useEffect(() => {
    setNow(getServerNow());
    const id = setInterval(() => setNow(getServerNow()), intervalMs);
    return () => clearInterval(id);
  }, [getServerNow, intervalMs, config?.now]);
  return now;
}

export function computeStage(now, deadlines) {
  if (!deadlines) return 'etapa1';
  const t = now.getTime();
  if (t < new Date(deadlines.etapa1).getTime()) return 'etapa1';
  if (t < new Date(deadlines.etapa2).getTime()) return 'etapa2';
  if (t < new Date(deadlines.etapa3).getTime()) return 'etapa3';
  return 'final';
}
