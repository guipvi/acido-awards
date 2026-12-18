import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../api.js';
import { getStoredLang, localizeDateLabel, translate } from '../i18n.js';

const STORAGE_KEY = 'acido_lang';
const LanguageContext = createContext(null);

// Cache em memória das traduções automáticas de nomes de categorias/usuários.
const nameCache = new Map();

/* Mantém a inicial maiúscula quando o nome original começa com maiúscula. */
function matchInitialCase(source, translated) {
  if (typeof translated !== 'string' || !translated) return translated;
  const first = String(source || '').trim().charAt(0);
  const upper = first.toLocaleUpperCase('pt-BR');
  const lower = first.toLocaleLowerCase('pt-BR');
  if (first && upper === first && upper !== lower) {
    const tUpper = translated.charAt(0).toLocaleUpperCase('es');
    return tUpper + translated.slice(1);
  }
  return translated;
}

function readLang() {
  return getStoredLang();
}

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(readLang);

  useEffect(() => {
    document.documentElement.lang = lang === 'es' ? 'es' : 'pt-BR';
  }, [lang]);

  const setLang = useCallback((next) => {
    const value = next === 'es' ? 'es' : 'pt';
    if (value === readLang()) return;
    try {
      localStorage.setItem(STORAGE_KEY, value);
    } catch {
      /* ignore */
    }
    document.cookie = `${STORAGE_KEY}=${value}; path=/; max-age=31536000; SameSite=Lax`;
    setLangState(value);
    // Recarrega para que todos os textos (inclusive mensagens e rótulos da API)
    // sejam buscados já no novo idioma.
    window.location.reload();
  }, []);

  const t = useCallback((key, vars) => translate(lang, key, vars), [lang]);
  const tDate = useCallback((text) => localizeDateLabel(lang, text), [lang]);

  const value = useMemo(() => ({ lang, setLang, t, tDate }), [lang, setLang, t, tDate]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage fora do LanguageProvider');
  return ctx;
}

/*
 * Traduz automaticamente nomes de categorias (texto livre em português) para o
 * espanhol usando /api/translate. Quando o idioma é português, devolve o nome
 * original sem nenhuma chamada.
 */
export function useTranslatedNames(names) {
  const { lang } = useLanguage();
  const key = useMemo(() => {
    const unique = [...new Set((names || []).filter((n) => typeof n === 'string' && n.trim()))];
    unique.sort();
    return unique.join(String.fromCharCode(1));
  }, [names]);

  const [map, setMap] = useState({});

  useEffect(() => {
    if (lang !== 'es') {
      setMap({});
      return undefined;
    }
    const list = key ? key.split(String.fromCharCode(1)) : [];
    if (!list.length) {
      setMap({});
      return undefined;
    }
    let cancelled = false;
    const apply = () => {
      if (cancelled) return;
      const next = {};
      for (const name of list) next[name] = nameCache.get(name) || name;
      setMap(next);
    };
    const missing = list.filter((name) => !nameCache.has(name));
    apply();
    if (!missing.length) return undefined;
    api('/translate', { method: 'POST', body: { texts: missing, target: 'es' } })
      .then((res) => {
        const translations = res?.translations || {};
        for (const [source, translated] of Object.entries(translations)) {
          if (translated) nameCache.set(source, matchInitialCase(source, translated));
        }
        apply();
      })
      .catch(() => {
        /* Falha na tradução automática: mantém o texto original. */
      });
    return () => {
      cancelled = true;
    };
  }, [key, lang]);

  return useCallback((name) => (lang === 'es' ? map[name] || name : name), [lang, map]);
}
