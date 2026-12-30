import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { AppState } from '../types';

export interface CloudConfig {
  url: string;
  anonKey: string;
}

export function getEnvSupabaseConfig(): CloudConfig {
  const env = import.meta.env as Record<string, string | undefined>;
  const url = (
    env.VITE_SUPABASE_URL ||
    env.NEXT_PUBLIC_SUPABASE_URL ||
    ''
  ).trim();
  const anonKey = (
    env.VITE_SUPABASE_ANON_KEY ||
    env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY ||
    ''
  ).trim();
  return { url, anonKey };
}

let cachedClient: SupabaseClient | null = null;
let cachedKey = '';

export function getSupabaseClient(url?: string, anonKey?: string): SupabaseClient | null {
  const env = getEnvSupabaseConfig();
  const finalUrl = (url || env.url).trim();
  const finalKey = (anonKey || env.anonKey).trim();
  if (!finalUrl || !finalKey) return null;

  const cacheId = `${finalUrl}::${finalKey}`;
  if (cachedClient && cachedKey === cacheId) return cachedClient;

  cachedClient = createClient(finalUrl, finalKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });
  cachedKey = cacheId;
  return cachedClient;
}

/**
 * Sanitiza las claves privadas locales antes de subir el estado a la nube,
 * para no guardar la API key de Gemini ni credenciales de Supabase en la base de datos.
 */
function sanitizeForCloud(state: AppState): AppState {
  return {
    ...state,
    settings: {
      ...state.settings,
      geminiApiKey: '',
      supabaseUrl: '',
      supabaseAnonKey: '',
    },
  };
}

export interface RemoteBackup {
  data: AppState;
  updated_at: string;
}

export async function pushStateToCloud(
  client: SupabaseClient,
  userId: string,
  state: AppState
): Promise<{ updatedAt: string }> {
  const now = new Date().toISOString();
  const payload = {
    user_id: userId,
    data: sanitizeForCloud({ ...state, lastSaved: now }),
    updated_at: now,
  };
  const { error } = await client
    .from('diario_state')
    .upsert(payload, { onConflict: 'user_id' });
  if (error) throw error;
  return { updatedAt: now };
}

export async function pullStateFromCloud(
  client: SupabaseClient,
  userId: string
): Promise<RemoteBackup | null> {
  const { data, error } = await client
    .from('diario_state')
    .select('data, updated_at')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return {
    data: data.data as AppState,
    updated_at: data.updated_at as string,
  };
}
