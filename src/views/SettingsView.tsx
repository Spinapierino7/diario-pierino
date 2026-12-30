import React, { useEffect, useRef, useState } from 'react';
import {
  Cloud,
  CloudDownload,
  CloudUpload,
  Database,
  Download,
  Lock,
  LogOut,
  Palette,
  RotateCcw,
  Shield,
  Upload,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import { AppState, SectionId } from '../types';
import { downloadFile, sha256Simple, todayISO } from '../utils/helpers';
import {
  getEnvSupabaseConfig,
  getSupabaseClient,
  pullStateFromCloud,
  pushStateToCloud,
} from '../lib/supabase';
import { Badge, SectionHeader } from '../components/ui';

const MODULE_LABELS: { id: SectionId; label: string }[] = [
  { id: 'tasks', label: 'Tareas' },
  { id: 'calendar', label: 'Calendario' },
  { id: 'work', label: 'Corralón y Web' },
  { id: 'academic', label: 'UNS · Sistemas' },
  { id: 'roadmaps', label: 'Roadmaps & Cursos' },
  { id: 'habits', label: 'Hábitos' },
  { id: 'finance', label: 'Finanzas (ARS)' },
  { id: 'goals', label: 'Metas y Wishlist' },
  { id: 'personal', label: 'Espacio Personal' },
  { id: 'ai', label: 'Asistente IA' },
  { id: 'mail', label: 'Correo' },
];

export const SettingsView: React.FC = () => {
  const { state, updateSettings, importState, resetAll, notify } = useApp();
  const fileRef = useRef<HTMLInputElement>(null);
  const [newPin, setNewPin] = useState('');

  // Estado nube (Supabase)
  const envCfg = getEnvSupabaseConfig();
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [cloudUser, setCloudUser] = useState<{ id: string; email?: string } | null>(null);
  const [cloudBusy, setCloudBusy] = useState(false);
  const [cloudMsg, setCloudMsg] = useState('');

  const { settings } = state;
  const supabase = getSupabaseClient(settings.supabaseUrl, settings.supabaseAnonKey);

  useEffect(() => {
    if (!supabase) {
      setCloudUser(null);
      return;
    }
    supabase.auth.getSession().then(({ data }) => {
      const u = data.session?.user;
      setCloudUser(u ? { id: u.id, email: u.email } : null);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      const u = session?.user;
      setCloudUser(u ? { id: u.id, email: u.email } : null);
    });
    return () => sub.subscription.unsubscribe();
  }, [supabase]);

  const handleCloudAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setCloudBusy(true);
    setCloudMsg('');
    try {
      if (authMode === 'signup') {
        const { error } = await supabase.auth.signUp({
          email: authEmail.trim(),
          password: authPassword,
        });
        if (error) throw error;
        setCloudMsg('Cuenta creada. Si Supabase pide confirmación, revisá tu correo e iniciá sesión.');
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: authEmail.trim(),
          password: authPassword,
        });
        if (error) throw error;
        setCloudMsg('Sesión iniciada correctamente.');
        setAuthPassword('');
      }
    } catch (err) {
      setCloudMsg(err instanceof Error ? err.message : 'Error de autenticación');
    } finally {
      setCloudBusy(false);
    }
  };

  const handlePushCloud = async () => {
    if (!supabase || !cloudUser) return;
    setCloudBusy(true);
    setCloudMsg('');
    try {
      const { updatedAt } = await pushStateToCloud(supabase, cloudUser.id, state);
      updateSettings({ lastCloudSync: updatedAt });
      setCloudMsg(`Datos locales subidos (${new Date(updatedAt).toLocaleString('es-AR')}).`);
      notify('Sincronizado en la nube.');
    } catch (err) {
      setCloudMsg(err instanceof Error ? err.message : 'No se pudo subir a la nube.');
    } finally {
      setCloudBusy(false);
    }
  };

  const handlePullCloud = async () => {
    if (!supabase || !cloudUser) return;
    setCloudBusy(true);
    setCloudMsg('');
    try {
      const remote = await pullStateFromCloud(supabase, cloudUser.id);
      if (!remote) {
        setCloudMsg('Todavía no hay datos guardados en tu cuenta en la nube.');
        return;
      }
      const ok = window.confirm(
        `Se encontró una copia en la nube del ${new Date(remote.updated_at).toLocaleString(
          'es-AR'
        )}. ¿Querés reemplazar los datos locales por esa copia? (Recomendado: exportá un respaldo JSON antes si tenés cambios sin subir.)`
      );
      if (!ok) return;
      importState(remote.data);
      updateSettings({ lastCloudSync: remote.updated_at });
      setCloudMsg('Datos descargados desde la nube.');
    } catch (err) {
      setCloudMsg(err instanceof Error ? err.message : 'No se pudo descargar de la nube.');
    } finally {
      setCloudBusy(false);
    }
  };

  const handleSignOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setCloudUser(null);
    setCloudMsg('Sesión cerrada.');
  };

  const exportBackup = () => {
    downloadFile(
      `diario-respaldo-${todayISO()}.json`,
      JSON.stringify(state, null, 2),
      'application/json;charset=utf-8'
    );
    notify('Respaldo JSON descargado.');
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as AppState;
      importState(parsed);
    } catch {
      notify('Archivo inválido. Usá un respaldo JSON exportado por Diario.');
    }
    e.target.value = '';
  };

  const enablePin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPin.trim().length < 4) {
      notify('Elegí un PIN de al menos 4 dígitos.');
      return;
    }
    const h = await sha256Simple(newPin.trim());
    updateSettings({ pinEnabled: true, pinHash: h });
    setNewPin('');
    notify('Bloqueo por PIN activado.');
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Personalización & Privacidad"
        title="Apariencia y datos"
        subtitle="Todos los cambios se guardan automáticamente en este dispositivo."
      />

      {/* Identidad */}
      <section className="card-paper p-5 space-y-4">
        <h2 className="font-editorial text-2xl font-semibold text-ink flex items-center gap-2">
          <Palette className="w-5 h-5 text-accent" /> Identidad y estética
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="text-xs text-muted block">
            Tu nombre
            <input
              value={settings.userName}
              onChange={(e) => updateSettings({ userName: e.target.value })}
              className="input-paper w-full mt-1"
            />
          </label>
          <label className="text-xs text-muted block">
            Nombre del proyecto
            <input
              value={settings.projectTitle}
              onChange={(e) => updateSettings({ projectTitle: e.target.value })}
              className="input-paper w-full mt-1"
            />
          </label>
        </div>

        {/* Paleta */}
        <div>
          <span className="text-xs text-muted block mb-2">Tema de colores</span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {(
              [
                ['clasico', 'Dark Academia Clásico'],
                ['salvia', 'Biblioteca de Salvia'],
                ['espresso', 'Café Vintage'],
                ['rio', 'Río de la Plata'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                onClick={() => updateSettings({ theme: id })}
                className={`p-3 rounded-xl border text-xs font-medium transition-colors ${
                  settings.theme === id
                    ? 'border-sage bg-sage-soft/60 text-ink'
                    : 'border-borderc bg-paper text-muted hover:text-ink'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Modo + Tipografía */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <span className="text-xs text-muted block mb-2">Modo</span>
            <div className="flex gap-2">
              <button
                onClick={() => updateSettings({ darkMode: false })}
                className={`flex-1 py-2 rounded-lg border text-xs ${
                  !settings.darkMode ? 'bg-accent text-surface dark:text-[#120f0c] border-accent' : 'bg-paper border-borderc text-muted'
                }`}
              >
                Claro (papel hueso)
              </button>
              <button
                onClick={() => updateSettings({ darkMode: true })}
                className={`flex-1 py-2 rounded-lg border text-xs ${
                  settings.darkMode ? 'bg-accent text-surface dark:text-[#120f0c] border-accent' : 'bg-paper border-borderc text-muted'
                }`}
              >
                Oscuro (noche real)
              </button>
            </div>
          </div>

          <div>
            <span className="text-xs text-muted block mb-2">Tipografía</span>
            <select
              value={settings.fontPreset}
              onChange={(e) =>
                updateSettings({ fontPreset: e.target.value as typeof settings.fontPreset })
              }
              className="input-paper w-full"
            >
              <option value="editorial">Editorial (Cormorant + Inter)</option>
              <option value="serif">Literaria (Playfair + Lora)</option>
              <option value="clean">Moderna limpia (Inter)</option>
            </select>
          </div>
        </div>

        {/* Tipo de papel */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
          <div>
            <span className="text-xs text-muted block mb-1.5">Tipo de fondo / papel</span>
            <select
              value={settings.paperStyle}
              onChange={(e) =>
                updateSettings({ paperStyle: e.target.value as typeof settings.paperStyle })
              }
              className="input-paper w-full"
            >
              <option value="textured">Hoja con textura sutil</option>
              <option value="plain">Liso limpio</option>
              <option value="dotted">Punteado</option>
              <option value="grid">Cuadriculado</option>
              <option value="lined">Rayado</option>
            </select>
          </div>
          <label className="text-xs text-muted block">
            Intensidad del patrón ({Math.round(settings.patternOpacity * 100)}%)
            <input
              type="range"
              min={0.05}
              max={0.55}
              step={0.02}
              value={settings.patternOpacity}
              onChange={(e) => updateSettings({ patternOpacity: Number(e.target.value) })}
              className="w-full mt-2 accent-[#5e735a]"
            />
          </label>
          <label className="text-xs text-muted block">
            Tamaño del patrón ({settings.patternSize}px)
            <input
              type="range"
              min={16}
              max={36}
              step={2}
              value={settings.patternSize}
              onChange={(e) => updateSettings({ patternSize: Number(e.target.value) })}
              className="w-full mt-2 accent-[#5e735a]"
            />
          </label>
        </div>

        {/* Fondos patagónicos translúcidos */}
        <div className="pt-2 border-t border-borderc space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span className="text-xs text-muted">Fondo fotográfico translúcido (Patagonia)</span>
            <label className="text-xs text-muted flex items-center gap-2">
              <span>Transparencia ({Math.round((settings.bgSceneOpacity ?? 0.16) * 100)}%)</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={settings.bgSceneOpacity ?? 0.16}
                onChange={(e) => updateSettings({ bgSceneOpacity: Number(e.target.value) })}
                className="w-32 accent-[#5e735a]"
              />
            </label>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
            {(
              [
                { id: 'none', label: 'Sin foto', img: '' },
                { id: 'chalten', label: 'El Chaltén · Fitz Roy', img: '/backgrounds/el-chalten.jpg' },
                { id: 'bariloche', label: 'Bariloche · Nahuel Huapi', img: '/backgrounds/bariloche.jpg' },
                { id: 'cajon', label: 'Cajón del Azul', img: '/backgrounds/cajon-del-azul.jpg' },
                { id: 'hieloazul', label: 'Hielo Azul', img: '/backgrounds/hieloazul.jpg' },
              ] as const
            ).map((sc) => {
              const active = (settings.bgScene ?? 'chalten') === sc.id;
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => updateSettings({ bgScene: sc.id })}
                  className={`rounded-xl border overflow-hidden text-left transition-all ${
                    active ? 'ring-2 ring-sage border-sage' : 'border-borderc hover:border-muted'
                  }`}
                >
                  <div className="h-16 bg-surface-2 relative overflow-hidden flex items-center justify-center">
                    {sc.img ? (
                      <img src={sc.img} alt={sc.label} className="w-full h-full object-cover opacity-85" />
                    ) : (
                      <span className="text-[11px] text-muted">Solo papel</span>
                    )}
                  </div>
                  <div className="px-2.5 py-1.5 text-[11px] font-medium text-ink truncate bg-paper">
                    {sc.label}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Detalles decorativos */}
        <div className="flex flex-wrap gap-4 pt-2 border-t border-borderc text-sm">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.showArgDetails}
              onChange={(e) => updateSettings({ showArgDetails: e.target.checked })}
              className="accent-[#5e735a]"
            />
            <span className="text-xs text-ink">Detalles argentinos (cinta celeste, ★★★, mate)</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.showSubtleFandom}
              onChange={(e) => updateSettings({ showSubtleFandom: e.target.checked })}
              className="accent-[#5e735a]"
            />
            <span className="text-xs text-ink">Guiños sutiles en pie de menú (Bleach / Dexter)</span>
          </label>
        </div>
      </section>

      {/* Módulos visibles y preferencias */}
      <section className="card-paper p-5 space-y-4">
        <h2 className="font-editorial text-2xl font-semibold text-ink">Módulos visibles y región</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {MODULE_LABELS.map((m) => (
            <label
              key={m.id}
              className="flex items-center gap-2 px-3 py-2 rounded-lg border border-borderc bg-paper text-xs cursor-pointer"
            >
              <input
                type="checkbox"
                checked={settings.visibleModules[m.id] !== false}
                onChange={(e) =>
                  updateSettings({
                    visibleModules: { ...settings.visibleModules, [m.id]: e.target.checked },
                  })
                }
                className="accent-[#5e735a]"
              />
              <span>{m.label}</span>
            </label>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
          <label className="text-xs text-muted block">
            Moneda principal
            <select
              value={settings.currency}
              onChange={(e) => updateSettings({ currency: e.target.value })}
              className="input-paper w-full mt-1"
            >
              <option value="ARS">ARS (Pesos argentinos)</option>
              <option value="USD">USD (Dólares)</option>
              <option value="EUR">EUR (Euros)</option>
            </select>
          </label>
          <label className="text-xs text-muted block">
            Idioma
            <select
              value={settings.language}
              onChange={(e) =>
                updateSettings({ language: e.target.value as typeof settings.language })
              }
              className="input-paper w-full mt-1"
            >
              <option value="es-AR">Español (Argentina)</option>
              <option value="es">Español neutro</option>
              <option value="en">English</option>
            </select>
          </label>
          <label className="text-xs text-muted block">
            Zona horaria
            <input
              value={settings.timezone}
              onChange={(e) => updateSettings({ timezone: e.target.value })}
              className="input-paper w-full mt-1"
            />
          </label>
        </div>
      </section>

      {/* Seguridad & PIN */}
      <section className="card-paper p-5 space-y-3">
        <h2 className="font-editorial text-2xl font-semibold text-ink flex items-center gap-2">
          <Lock className="w-5 h-5 text-accent" /> Bloqueo privado (PIN local)
        </h2>
        {settings.pinEnabled ? (
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs text-sage">
              <Shield className="w-4 h-4" /> PIN activo (hash SHA-256 guardado localmente).
            </div>
            <button
              onClick={() => updateSettings({ pinEnabled: false, pinHash: undefined })}
              className="btn-ghost text-xs"
            >
              Desactivar PIN
            </button>
          </div>
        ) : (
          <form onSubmit={enablePin} className="flex flex-col sm:flex-row gap-2">
            <input
              type="password"
              inputMode="numeric"
              value={newPin}
              onChange={(e) => setNewPin(e.target.value)}
              placeholder="Nuevo PIN (mín. 4 dígitos)"
              className="input-paper flex-1"
            />
            <button type="submit" className="btn-primary text-xs">
              Activar bloqueo
            </button>
          </form>
        )}
      </section>

      {/* Respaldos y Supabase */}
      <section className="card-paper p-5 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h2 className="font-editorial text-2xl font-semibold text-ink flex items-center gap-2">
            <Database className="w-5 h-5 text-sage" /> Almacenamiento y respaldos
          </h2>
          <Badge variant="sage">Auto-guardado local activo</Badge>
        </div>
        <p className="text-xs text-muted leading-relaxed">
          Tus datos se guardan actualmente en el <code className="font-mono">localStorage</code> de tu navegador (ningún dato sale de tu equipo). Exportá un respaldo JSON periódicamente para tener copia de seguridad o pasarlo a otro dispositivo.
        </p>

        <div className="flex flex-wrap gap-2">
          <input ref={fileRef} type="file" accept=".json" onChange={handleImport} className="hidden" />
          <button onClick={exportBackup} className="btn-sage flex items-center gap-1.5 text-xs">
            <Download className="w-4 h-4" /> Exportar respaldo JSON
          </button>
          <button onClick={() => fileRef.current?.click()} className="btn-ghost flex items-center gap-1.5 text-xs">
            <Upload className="w-4 h-4" /> Importar respaldo JSON
          </button>
          <button
            onClick={() => {
              if (window.confirm('¿Seguro que querés borrar todos los datos locales de Diario? Exportá un respaldo antes.')) {
                resetAll();
              }
            }}
            className="btn-ghost text-xs text-danger flex items-center gap-1.5 ml-auto"
          >
            <RotateCcw className="w-4 h-4" /> Reiniciar todo
          </button>
        </div>

        <div className="p-4 rounded-xl border border-borderc bg-paper space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-editorial text-xl font-semibold text-ink flex items-center gap-2">
              <Cloud className="w-4 h-4 text-sage" /> Sincronización en la nube (Supabase)
            </h3>
            <Badge variant={cloudUser ? 'sage' : supabase ? 'accent' : 'neutral'}>
              {cloudUser ? 'Conectado' : supabase ? 'Listo para iniciar sesión' : 'Sin configurar'}
            </Badge>
          </div>

          {!envCfg.url && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                value={settings.supabaseUrl || ''}
                onChange={(e) => updateSettings({ supabaseUrl: e.target.value })}
                placeholder="Supabase Project URL (https://...supabase.co)"
                className="input-paper text-xs"
              />
              <input
                type="password"
                value={settings.supabaseAnonKey || ''}
                onChange={(e) => updateSettings({ supabaseAnonKey: e.target.value })}
                placeholder="Supabase anon / public key"
                className="input-paper text-xs"
              />
            </div>
          )}

          {!supabase ? (
            <p className="text-xs text-muted">
              Pegá tu URL y <code className="font-mono">anon key</code> de Supabase (o cargalas en Vercel como{' '}
              <code className="font-mono">VITE_SUPABASE_URL</code> y{' '}
              <code className="font-mono">VITE_SUPABASE_ANON_KEY</code>). Guía completa en{' '}
              <code className="font-mono">DEPLOY_NUBE.md</code>.
            </p>
          ) : !cloudUser ? (
            <form onSubmit={handleCloudAuth} className="space-y-2.5">
              <div className="flex gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setAuthMode('login')}
                  className={`px-2.5 py-1 rounded-lg border ${
                    authMode === 'login' ? 'bg-accent text-surface dark:text-[#120f0c] border-accent' : 'border-borderc text-muted'
                  }`}
                >
                  Iniciar sesión
                </button>
                <button
                  type="button"
                  onClick={() => setAuthMode('signup')}
                  className={`px-2.5 py-1 rounded-lg border ${
                    authMode === 'signup' ? 'bg-accent text-surface dark:text-[#120f0c] border-accent' : 'border-borderc text-muted'
                  }`}
                >
                  Crear cuenta
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  required
                  type="email"
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  placeholder="Tu correo"
                  className="input-paper text-xs"
                />
                <input
                  required
                  type="password"
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder="Contraseña (mín. 6 caracteres)"
                  className="input-paper text-xs"
                />
                <button type="submit" disabled={cloudBusy} className="btn-primary text-xs">
                  {cloudBusy ? 'Procesando...' : authMode === 'login' ? 'Entrar' : 'Registrarme'}
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-ink">
                  Sesión activa: <strong>{cloudUser.email}</strong>
                </span>
                <button onClick={handleSignOut} className="text-muted hover:text-danger flex items-center gap-1">
                  <LogOut className="w-3.5 h-3.5" /> Salir
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  onClick={handlePushCloud}
                  disabled={cloudBusy}
                  className="btn-sage text-xs flex items-center gap-1.5"
                >
                  <CloudUpload className="w-3.5 h-3.5" /> Subir datos locales a la nube
                </button>
                <button
                  onClick={handlePullCloud}
                  disabled={cloudBusy}
                  className="btn-ghost text-xs flex items-center gap-1.5"
                >
                  <CloudDownload className="w-3.5 h-3.5" /> Traer datos desde la nube
                </button>
              </div>

              <label className="flex items-center gap-2 text-xs text-ink cursor-pointer">
                <input
                  type="checkbox"
                  checked={!!settings.cloudAutoSync}
                  onChange={(e) => updateSettings({ cloudAutoSync: e.target.checked })}
                  className="accent-[#5e735a]"
                />
                Activar auto-subida a la nube cada vez que hago un cambio
              </label>

              {settings.lastCloudSync && (
                <p className="text-[11px] text-muted">
                  Última sincronización: {new Date(settings.lastCloudSync).toLocaleString('es-AR')}
                </p>
              )}
            </div>
          )}

          {cloudMsg && <p className="text-xs text-accent">{cloudMsg}</p>}
          <p className="text-[11px] text-muted">
            Nota: tus claves locales (API key de Gemini y credenciales) nunca se suben a la base de datos. Usá solo la clave pública <code className="font-mono">anon</code> y activá RLS con <code className="font-mono">supabase/schema.sql</code>.
          </p>
        </div>
      </section>
    </div>
  );
};
