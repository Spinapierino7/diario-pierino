import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useRef,
} from 'react';
import { AppState, AppSettings, SectionId } from '../types';
import { loadState, saveState, createInitialState, STORAGE_KEY } from './storage';
import {
  getSupabaseClient,
  pullStateFromCloud,
  pushStateToCloud,
} from '../lib/supabase';

export type CloudStatus = 'unconfigured' | 'signed_out' | 'syncing' | 'synced' | 'error';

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
  cloudStatus: CloudStatus;
  cloudError: string | null;
  cloudUserEmail: string | null;
  syncNow: (direction?: 'auto' | 'push' | 'pull') => Promise<void>;
}

const SAFETY_BACKUP_KEY = 'diario_pierino_safety_backup';
const AppContext = createContext<AppContextValue | null>(null);

function hasUserContent(s: AppState): boolean {
  return (
    s.tasks.length > 0 ||
    s.events.length > 0 ||
    s.postIts.length > 0 ||
    s.countdowns.length > 0 ||
    s.shortcuts.length > 0 ||
    s.contentPosts.length > 0 ||
    s.workProjects.length > 0 ||
    s.workContacts.length > 0 ||
    s.workEmails.length > 0 ||
    s.workDocs.length > 0 ||
    s.subjects.length > 0 ||
    s.exams.length > 0 ||
    s.grades.length > 0 ||
    s.studyNotes.length > 0 ||
    s.courses.length > 0 ||
    s.habits.length > 0 ||
    s.transactions.length > 0 ||
    s.debts.length > 0 ||
    s.savingGoals.length > 0 ||
    s.goals.length > 0 ||
    s.personalEntries.length > 0 ||
    s.savedAIQueries.length > 0
  );
}

function mergeIncomingState(prev: AppState, incoming: AppState, updatedAt?: string): AppState {
  const base = createInitialState();
  return {
    ...base,
    ...incoming,
    lastSaved: updatedAt || incoming.lastSaved || new Date().toISOString(),
    settings: {
      ...base.settings,
      ...(incoming.settings || {}),
      // Conservar credenciales locales si el respaldo/nube no las trae
      geminiApiKey: incoming.settings?.geminiApiKey || prev.settings.geminiApiKey || '',
      supabaseUrl: incoming.settings?.supabaseUrl || prev.settings.supabaseUrl || '',
      supabaseAnonKey: incoming.settings?.supabaseAnonKey || prev.settings.supabaseAnonKey || '',
      cloudAutoSync: incoming.settings?.cloudAutoSync ?? prev.settings.cloudAutoSync ?? true,
      lastCloudSync: updatedAt || prev.settings.lastCloudSync,
      visibleModules: {
        ...base.settings.visibleModules,
        ...(incoming.settings?.visibleModules || {}),
      },
    },
  };
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, rawSetState] = useState<AppState>(() => loadState());
  const [activeSection, setActiveSection] = useState<SectionId>('home');
  const [toast, setToast] = useState<string | null>(null);
  const [cloudStatus, setCloudStatus] = useState<CloudStatus>('unconfigured');
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [cloudUserEmail, setCloudUserEmail] = useState<string | null>(null);
  const [cloudUserId, setCloudUserId] = useState<string | null>(null);

  const stateRef = useRef<AppState>(state);
  const dirtyRef = useRef(false);
  const syncingRef = useRef(false);
  const initialSyncedUserRef = useRef<string | null>(null);

  stateRef.current = state;

  const notify = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  // Wrapper de setState que marca cambios reales del usuario y actualiza lastSaved
  const setState: React.Dispatch<React.SetStateAction<AppState>> = useCallback((updater) => {
    dirtyRef.current = true;
    rawSetState((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      return {
        ...next,
        lastSaved: new Date().toISOString(),
      };
    });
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

  // Detectar sesión de Supabase (y escuchar login/logout en vivo)
  useEffect(() => {
    const client = getSupabaseClient(state.settings.supabaseUrl, state.settings.supabaseAnonKey);
    if (!client) {
      setCloudStatus('unconfigured');
      setCloudUserId(null);
      setCloudUserEmail(null);
      return;
    }

    let cancelled = false;
    client.auth.getSession().then(({ data }) => {
      if (cancelled) return;
      const u = data.session?.user;
      if (u) {
        setCloudUserId(u.id);
        setCloudUserEmail(u.email || null);
      } else {
        setCloudUserId(null);
        setCloudUserEmail(null);
        setCloudStatus('signed_out');
      }
    });

    const { data: sub } = client.auth.onAuthStateChange((_event, session) => {
      if (cancelled) return;
      const u = session?.user;
      if (u) {
        setCloudUserId(u.id);
        setCloudUserEmail(u.email || null);
      } else {
        initialSyncedUserRef.current = null;
        setCloudUserId(null);
        setCloudUserEmail(null);
        setCloudStatus('signed_out');
      }
    });

    return () => {
      cancelled = true;
      sub.subscription.unsubscribe();
    };
  }, [state.settings.supabaseUrl, state.settings.supabaseAnonKey]);

  // Función central de sincronización bidireccional
  const syncNow = useCallback(
    async (direction: 'auto' | 'push' | 'pull' = 'auto') => {
      const current = stateRef.current;
      const client = getSupabaseClient(
        current.settings.supabaseUrl,
        current.settings.supabaseAnonKey
      );
      if (!client) {
        setCloudStatus('unconfigured');
        return;
      }
      if (syncingRef.current) return;

      try {
        const { data: sessData } = await client.auth.getSession();
        const user = sessData.session?.user;
        if (!user) {
          setCloudStatus('signed_out');
          return;
        }

        syncingRef.current = true;
        setCloudStatus('syncing');
        setCloudError(null);

        if (direction === 'push') {
          dirtyRef.current = false;
          const { updatedAt } = await pushStateToCloud(client, user.id, stateRef.current);
          rawSetState((prev) => ({
            ...prev,
            lastSaved: updatedAt,
            settings: { ...prev.settings, lastCloudSync: updatedAt },
          }));
          setCloudStatus('synced');
          return;
        }

        const remote = await pullStateFromCloud(client, user.id);

        if (direction === 'pull') {
          if (!remote) {
            setCloudStatus('synced');
            notify('Todavía no hay datos guardados en la nube.');
            return;
          }
          try {
            localStorage.setItem(SAFETY_BACKUP_KEY, JSON.stringify(stateRef.current));
          } catch {
            // ignorar
          }
          dirtyRef.current = false;
          rawSetState((prev) => mergeIncomingState(prev, remote.data, remote.updated_at));
          setCloudStatus('synced');
          notify('Datos actualizados desde la nube.');
          return;
        }

        // Modo 'auto' bidireccional inteligente
        const local = stateRef.current;
        const localHasData = hasUserContent(local);
        const remoteHasData = remote ? hasUserContent(remote.data) : false;

        if (!remote) {
          if (localHasData) {
            dirtyRef.current = false;
            const { updatedAt } = await pushStateToCloud(client, user.id, local);
            rawSetState((prev) => ({
              ...prev,
              lastSaved: updatedAt,
              settings: { ...prev.settings, lastCloudSync: updatedAt },
            }));
          }
          setCloudStatus('synced');
          return;
        }

        const remoteTime = new Date(remote.updated_at).getTime() || 0;
        const localTime = new Date(local.lastSaved || 0).getTime() || 0;

        if (!localHasData && remoteHasData) {
          // Dispositivo nuevo (ej: celular recién abierto) -> bajar nube
          dirtyRef.current = false;
          rawSetState((prev) => mergeIncomingState(prev, remote.data, remote.updated_at));
          setCloudStatus('synced');
          notify('Tus datos se cargaron desde la nube.');
        } else if (remoteTime > localTime + 1500 && !dirtyRef.current) {
          // La nube tiene una versión más nueva -> bajar nube con backup local
          try {
            localStorage.setItem(SAFETY_BACKUP_KEY, JSON.stringify(local));
          } catch {
            // ignorar
          }
          dirtyRef.current = false;
          rawSetState((prev) => mergeIncomingState(prev, remote.data, remote.updated_at));
          setCloudStatus('synced');
        } else if (dirtyRef.current || (localHasData && !remoteHasData) || localTime > remoteTime + 1500) {
          // Local tiene cambios más nuevos -> subir a la nube
          dirtyRef.current = false;
          const { updatedAt } = await pushStateToCloud(client, user.id, local);
          rawSetState((prev) => ({
            ...prev,
            lastSaved: updatedAt,
            settings: { ...prev.settings, lastCloudSync: updatedAt },
          }));
          setCloudStatus('synced');
        } else {
          setCloudStatus('synced');
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Error de sincronización';
        setCloudError(msg);
        setCloudStatus('error');
      } finally {
        syncingRef.current = false;
      }
    },
    [notify]
  );

  // Al conectar usuario, hacer sync inicial automático (trae o sube según corresponda)
  useEffect(() => {
    if (!cloudUserId) return;
    if (initialSyncedUserRef.current === cloudUserId) return;
    initialSyncedUserRef.current = cloudUserId;
    syncNow('auto');
  }, [cloudUserId, syncNow]);

  // Auto-subida cada vez que el usuario cambia algo (debounce 1.5s)
  useEffect(() => {
    if (!cloudUserId) return;
    if (state.settings.cloudAutoSync === false) return;
    if (!dirtyRef.current) return;

    const timer = setTimeout(() => {
      syncNow('push');
    }, 1500);

    return () => clearTimeout(timer);
  }, [state, cloudUserId, syncNow]);

  // Al volver a la app/pestaña (celular o PC) o recuperar internet, revisar novedades en la nube
  useEffect(() => {
    if (!cloudUserId) return;
    const handleFocus = () => {
      if (document.visibilityState === 'visible') {
        syncNow('auto');
      }
    };
    window.addEventListener('focus', handleFocus);
    window.addEventListener('online', handleFocus);
    document.addEventListener('visibilitychange', handleFocus);
    return () => {
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('online', handleFocus);
      document.removeEventListener('visibilitychange', handleFocus);
    };
  }, [cloudUserId, syncNow]);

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

  const updateSettings = useCallback(
    (patch: Partial<AppSettings>) => {
      setState((prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          ...patch,
        },
      }));
    },
    [setState]
  );

  const resetAll = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    dirtyRef.current = false;
    rawSetState(createInitialState());
    notify('Datos reiniciados.');
  }, [notify]);

  const importState = useCallback(
    (incoming: AppState) => {
      dirtyRef.current = true;
      rawSetState((prev) => mergeIncomingState(prev, incoming));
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
        cloudStatus,
        cloudError,
        cloudUserEmail,
        syncNow,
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
