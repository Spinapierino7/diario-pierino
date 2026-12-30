import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { AppState, AppSettings, SectionId } from '../types';
import { loadState, saveState, createInitialState, STORAGE_KEY } from './storage';
import { getSupabaseClient, pushStateToCloud } from '../lib/supabase';

interface AppContextValue {
  state: AppState;
  setState: React.Dispatch<React.SetStateAction<AppState>>;
  updateSettings: (patch: Partial<AppSettings>) => void;
  activeSection: SectionId;
  setActiveSection: (s: SectionId) => void;
  resetAll: () => void;
  importState: (newState: AppState) => void;
  toast: string | null;
  notify: (msg: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AppState>(() => loadState());
  const [activeSection, setActiveSection] = useState<SectionId>('home');
  const [toast, setToast] = useState<string | null>(null);

  const notify = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  // Guardado automático en localStorage
  useEffect(() => {
    saveState(state);
  }, [state]);

  // Auto-sincronización opcional a Supabase (con debounce para no saturar)
  useEffect(() => {
    if (!state.settings.cloudAutoSync) return;
    const client = getSupabaseClient(state.settings.supabaseUrl, state.settings.supabaseAnonKey);
    if (!client) return;

    const timer = setTimeout(async () => {
      try {
        const { data } = await client.auth.getSession();
        const userId = data.session?.user?.id;
        if (!userId) return;
        await pushStateToCloud(client, userId, state);
      } catch {
        // Silencioso en auto-sync; el usuario puede ver errores desde el botón manual.
      }
    }, 2500);

    return () => clearTimeout(timer);
  }, [state]);

  // Aplicar tema, modo oscuro, fondo y tipografía al DOM
  useEffect(() => {
    const root = document.documentElement;
    const { theme, darkMode, paperStyle, patternOpacity, patternSize, fontPreset } = state.settings;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');

    root.setAttribute('data-theme', theme);
    root.setAttribute('data-font', fontPreset);
    root.style.setProperty('--pattern-opacity', String(patternOpacity));
    root.style.setProperty('--pattern-size', `${patternSize}px`);

    const paperEl = document.body;
    paperEl.classList.add('paper-bg');
    paperEl.setAttribute('data-paper', paperStyle);

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', darkMode ? '#0e0c0a' : '#3E2E23');
  }, [state.settings]);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ...patch,
      },
    }));
  }, []);

  const resetAll = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setState(createInitialState());
    notify('Datos reiniciados.');
  }, [notify]);

  const importState = useCallback(
    (incoming: AppState) => {
      const base = createInitialState();
      setState((prev) => ({
        ...base,
        ...incoming,
        settings: {
          ...base.settings,
          ...(incoming.settings || {}),
          // Conservar credenciales locales si el respaldo/nube no las trae
          geminiApiKey: incoming.settings?.geminiApiKey || prev.settings.geminiApiKey || '',
          supabaseUrl: incoming.settings?.supabaseUrl || prev.settings.supabaseUrl || '',
          supabaseAnonKey: incoming.settings?.supabaseAnonKey || prev.settings.supabaseAnonKey || '',
          cloudAutoSync:
            incoming.settings?.cloudAutoSync ?? prev.settings.cloudAutoSync ?? false,
          visibleModules: {
            ...base.settings.visibleModules,
            ...(incoming.settings?.visibleModules || {}),
          },
        },
      }));
      notify('Respaldo importado correctamente.');
    },
    [notify]
  );

  return (
    <AppContext.Provider
      value={{
        state,
        setState,
        updateSettings,
        activeSection,
        setActiveSection,
        resetAll,
        importState,
        toast,
        notify,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp debe usarse dentro de AppProvider');
  return ctx;
}
