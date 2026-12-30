import React, { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  BookOpen,
  Briefcase,
  Calendar,
  CheckSquare,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Cloud,
  CloudOff,
  Flame,
  GraduationCap,
  Heart,
  Home,
  Loader2,
  Mail,
  Map,
  Menu,
  Moon,
  Search,
  Settings,
  Sparkles,
  Sun,
  Target,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import { SectionId } from '../types';
import { MateIcon } from './ui';

interface NavGroup {
  id: string;
  label: string;
  items: { id: SectionId; label: string; icon: React.ReactNode }[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    id: 'principal',
    label: 'Principal',
    items: [
      { id: 'home', label: 'Inicio', icon: <Home className="w-4 h-4" /> },
      { id: 'tasks', label: 'Tareas', icon: <CheckSquare className="w-4 h-4" /> },
      { id: 'calendar', label: 'Calendario', icon: <Calendar className="w-4 h-4" /> },
    ],
  },
  {
    id: 'estudio_trabajo',
    label: 'Facultad y Trabajo',
    items: [
      { id: 'work', label: 'Corralón y Web', icon: <Briefcase className="w-4 h-4" /> },
      { id: 'academic', label: 'UNS · Sistemas', icon: <GraduationCap className="w-4 h-4" /> },
      { id: 'roadmaps', label: 'Roadmaps & Cursos', icon: <Map className="w-4 h-4" /> },
    ],
  },
  {
    id: 'vida',
    label: 'Vida Personal',
    items: [
      { id: 'habits', label: 'Hábitos', icon: <Flame className="w-4 h-4" /> },
      { id: 'finance', label: 'Finanzas (ARS)', icon: <Wallet className="w-4 h-4" /> },
      { id: 'goals', label: 'Metas y Wishlist', icon: <Target className="w-4 h-4" /> },
      { id: 'personal', label: 'Espacio Personal', icon: <Heart className="w-4 h-4" /> },
    ],
  },
  {
    id: 'herramientas',
    label: 'Herramientas',
    items: [
      { id: 'ai', label: 'Asistente IA', icon: <Sparkles className="w-4 h-4" /> },
      { id: 'mail', label: 'Correo', icon: <Mail className="w-4 h-4" /> },
      { id: 'settings', label: 'Apariencia y Datos', icon: <Settings className="w-4 h-4" /> },
    ],
  },
];

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    state,
    setState,
    updateSettings,
    activeSection,
    setActiveSection,
    cloudStatus,
    cloudError,
    syncNow,
  } = useApp();
  const bgScene = state.settings.bgScene || 'none';
  const bgSceneOpacity = state.settings.bgSceneOpacity ?? 0.16;
  const sceneFile: Record<string, string> = {
    bariloche: '/backgrounds/bariloche.jpg',
    chalten: '/backgrounds/el-chalten.jpg',
    cajon: '/backgrounds/cajon-del-azul.jpg',
    hieloazul: '/backgrounds/hieloazul.jpg',
  };
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    principal: true,
    estudio_trabajo: true,
    vida: true,
    herramientas: true,
  });
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  // Atajo Ctrl+K para buscar
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
        setNotifOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const clock = now.toLocaleTimeString('es-AR', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  const pendingTasksCount = state.tasks.filter((t) => !t.completed).length;
  const unreadNotifs = state.notifications.filter((n) => !n.read).length;

  // Buscador global
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const results: { type: string; title: string; subtitle?: string; target: SectionId }[] = [];

    state.tasks
      .filter((t) => t.title.toLowerCase().includes(q) || (t.notes || '').toLowerCase().includes(q))
      .slice(0, 5)
      .forEach((t) =>
        results.push({ type: 'Tarea', title: t.title, subtitle: t.date, target: 'tasks' })
      );

    state.events
      .filter((e) => e.title.toLowerCase().includes(q))
      .slice(0, 5)
      .forEach((e) =>
        results.push({ type: 'Evento', title: e.title, subtitle: e.date, target: 'calendar' })
      );

    state.courses
      .filter((c) => c.title.toLowerCase().includes(q))
      .slice(0, 5)
      .forEach((c) =>
        results.push({ type: 'Curso', title: c.title, subtitle: c.platform, target: 'roadmaps' })
      );

    state.subjects
      .filter((s) => s.name.toLowerCase().includes(q))
      .slice(0, 4)
      .forEach((s) =>
        results.push({ type: 'Materia', title: s.name, subtitle: s.professor, target: 'academic' })
      );

    state.contentPosts
      .filter((p) => p.title.toLowerCase().includes(q))
      .slice(0, 4)
      .forEach((p) =>
        results.push({ type: 'Publicación', title: p.title, subtitle: p.channel, target: 'work' })
      );

    state.workProjects
      .filter((p) => p.name.toLowerCase().includes(q))
      .slice(0, 4)
      .forEach((p) =>
        results.push({ type: 'Proyecto', title: p.name, subtitle: p.client, target: 'work' })
      );

    state.personalEntries
      .filter((p) => p.title.toLowerCase().includes(q) || p.content.toLowerCase().includes(q))
      .slice(0, 4)
      .forEach((p) =>
        results.push({ type: 'Personal', title: p.title, subtitle: p.date, target: 'personal' })
      );

    return results;
  }, [searchQuery, state]);

  const navigate = (id: SectionId) => {
    setActiveSection(id);
    setMobileOpen(false);
  };

  const sidebarContent = (isMobile = false) => (
    <div className="flex flex-col h-full">
      {/* Brand */}
      <div className="flex items-center justify-between px-4 py-4 border-b border-borderc">
        <button
          onClick={() => navigate('home')}
          className="flex items-center gap-2.5 text-left min-w-0"
        >
          <div className="w-8 h-8 rounded-lg bg-accent text-surface dark:text-[#120f0c] flex items-center justify-center shrink-0">
            <BookOpen className="w-4 h-4" />
          </div>
          {(!collapsed || isMobile) && (
            <div className="min-w-0">
              <div className="font-editorial text-xl font-bold leading-none text-ink truncate">
                {state.settings.projectTitle}
              </div>
              <div className="text-[10px] text-muted tracking-wider uppercase mt-0.5 flex items-center gap-1">
                <span>{state.settings.userName.split(' ')[0]}</span>
                {state.settings.showArgDetails && (
                  <span className="text-gold tracking-[0.12em]">★★★</span>
                )}
              </div>
            </div>
          )}
        </button>

        {!isMobile ? (
          <button
            onClick={() => setCollapsed((c) => !c)}
            className="p-1.5 rounded-lg hover:bg-surface-2 text-muted"
            title={collapsed ? 'Expandir menú' : 'Contraer menú'}
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        ) : (
          <button
            onClick={() => setMobileOpen(false)}
            className="p-1.5 rounded-lg hover:bg-surface-2 text-muted"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-3">
        {NAV_GROUPS.map((group) => {
          const visibleItems = group.items.filter(
            (i) => i.id === 'home' || i.id === 'settings' || state.settings.visibleModules[i.id]
          );
          if (!visibleItems.length) return null;
          const isOpen = openGroups[group.id] ?? true;

          return (
            <div key={group.id}>
              {(!collapsed || isMobile) && (
                <button
                  onClick={() =>
                    setOpenGroups((prev) => ({ ...prev, [group.id]: !isOpen }))
                  }
                  className="w-full flex items-center justify-between px-2 py-1 text-[10px] uppercase tracking-[0.18em] text-muted font-medium hover:text-ink"
                >
                  <span>{group.label}</span>
                  <ChevronDown
                    className={`w-3 h-3 transition-transform ${isOpen ? '' : '-rotate-90'}`}
                  />
                </button>
              )}
              {(isOpen || (collapsed && !isMobile)) && (
                <div className="space-y-0.5 mt-1">
                  {visibleItems.map((item) => {
                    const active = activeSection === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() => navigate(item.id)}
                        title={collapsed && !isMobile ? item.label : undefined}
                        className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm transition-colors ${
                          active
                            ? 'bg-accent-soft text-ink font-medium border border-borderc'
                            : 'text-muted hover:text-ink hover:bg-surface-2/70'
                        } ${collapsed && !isMobile ? 'justify-center' : ''}`}
                      >
                        <span className={active ? 'text-accent' : ''}>{item.icon}</span>
                        {(!collapsed || isMobile) && (
                          <span className="truncate flex-1 text-left">{item.label}</span>
                        )}
                        {(!collapsed || isMobile) &&
                          item.id === 'tasks' &&
                          pendingTasksCount > 0 && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-danger-soft text-danger font-medium">
                              {pendingTasksCount}
                            </span>
                          )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* Pie lateral sutil */}
      {(!collapsed || isMobile) && (
        <div className="px-4 py-3 border-t border-borderc text-[11px] text-muted flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            {state.settings.showArgDetails && <MateIcon className="w-3.5 h-3.5 text-sage" />}
            <span>Local · Auto-guardado</span>
          </span>
          {state.settings.showSubtleFandom && (
            <span className="opacity-60 font-mono text-[10px]" title="Un pequeño guiño">
              ☾ · //
            </span>
          )}
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col relative z-10">
      {bgScene !== 'none' && sceneFile[bgScene] && (
        <div
          aria-hidden="true"
          className="scene-backdrop"
          style={{
            backgroundImage: `url(${sceneFile[bgScene]})`,
            opacity: bgSceneOpacity,
          }}
        />
      )}
      {state.settings.showArgDetails && <div className="arg-ribbon w-full shrink-0 relative z-10" />}

      <div className="flex flex-1 min-h-0 relative z-10">
        {/* Sidebar Desktop */}
        <aside
          className={`hidden lg:flex flex-col border-r border-borderc bg-surface/95 backdrop-blur-sm shrink-0 sticky top-0 h-screen transition-all duration-200 ${
            collapsed ? 'w-[68px]' : 'w-[248px]'
          }`}
        >
          {sidebarContent(false)}
        </aside>

        {/* Drawer Móvil */}
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div
              className="fixed inset-0 bg-black/50"
              onClick={() => setMobileOpen(false)}
            />
            <aside className="relative w-[264px] max-w-[82vw] bg-surface border-r border-borderc h-full z-10">
              {sidebarContent(true)}
            </aside>
          </div>
        )}

        {/* Contenido principal */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Topbar */}
          <header className="sticky top-0 z-30 h-14 px-4 sm:px-6 border-b border-borderc bg-surface/90 backdrop-blur-md flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setMobileOpen(true)}
                className="lg:hidden p-2 -ml-2 rounded-lg hover:bg-surface-2 text-ink"
                aria-label="Abrir menú"
              >
                <Menu className="w-5 h-5" />
              </button>
              <button
                onClick={() => setSearchOpen(true)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-borderc bg-paper text-muted text-xs sm:text-sm hover:border-sage transition-colors w-[150px] sm:w-[250px]"
              >
                <Search className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate flex-1 text-left">Buscar en Diario...</span>
                <kbd className="hidden sm:inline text-[10px] font-mono px-1 rounded bg-surface-2">
                  Ctrl K
                </kbd>
              </button>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              {/* Estado de sincronización en la nube */}
              <button
                onClick={() =>
                  cloudStatus === 'synced' || cloudStatus === 'error'
                    ? syncNow('auto')
                    : setActiveSection('settings')
                }
                title={
                  cloudStatus === 'synced'
                    ? 'Sincronizado en la nube (tocá para actualizar)'
                    : cloudStatus === 'syncing'
                    ? 'Sincronizando con Supabase...'
                    : cloudStatus === 'error'
                    ? `Error de nube: ${cloudError || 'revisar configuración'}`
                    : cloudStatus === 'signed_out'
                    ? 'Iniciá sesión para sincronizar entre PC y celular'
                    : 'Solo local — configurá Supabase en Apariencia y datos'
                }
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-medium transition-colors ${
                  cloudStatus === 'synced'
                    ? 'border-sage/40 bg-sage-soft/50 text-sage'
                    : cloudStatus === 'syncing'
                    ? 'border-accent/40 bg-accent-soft/60 text-accent'
                    : cloudStatus === 'error'
                    ? 'border-danger/40 bg-danger-soft/50 text-danger'
                    : 'border-borderc bg-paper text-muted hover:text-ink'
                }`}
              >
                {cloudStatus === 'syncing' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : cloudStatus === 'synced' ? (
                  <Cloud className="w-3.5 h-3.5" />
                ) : (
                  <CloudOff className="w-3.5 h-3.5" />
                )}
                <span className="hidden md:inline">
                  {cloudStatus === 'synced'
                    ? 'En la nube'
                    : cloudStatus === 'syncing'
                    ? 'Guardando...'
                    : cloudStatus === 'error'
                    ? 'Error nube'
                    : cloudStatus === 'signed_out'
                    ? 'Sin sesión'
                    : 'Local'}
                </span>
              </button>

              <div className="hidden sm:flex items-center gap-2 font-mono text-xs text-muted px-2.5 py-1 rounded-lg bg-surface-2/70">
                <span>{clock}</span>
              </div>

              {/* Notificaciones */}
              <div className="relative">
                <button
                  onClick={() => setNotifOpen((v) => !v)}
                  className="relative p-2 rounded-lg hover:bg-surface-2 text-muted hover:text-ink"
                  aria-label="Notificaciones"
                >
                  <Bell className="w-4 h-4" />
                  {unreadNotifs > 0 && (
                    <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-danger" />
                  )}
                </button>
                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 max-w-[90vw] card-paper p-3 z-50 animate-page">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-semibold uppercase tracking-wider text-muted">
                        Notificaciones
                      </span>
                      {state.notifications.length > 0 && (
                        <button
                          onClick={() =>
                            setState((prev) => ({
                              ...prev,
                              notifications: prev.notifications.map((n) => ({
                                ...n,
                                read: true,
                              })),
                            }))
                          }
                          className="text-[11px] text-sage hover:underline"
                        >
                          Marcar leídas
                        </button>
                      )}
                    </div>
                    {state.notifications.length === 0 ? (
                      <p className="text-xs text-muted py-4 text-center">
                        Todo en orden. No tenés alertas pendientes.
                      </p>
                    ) : (
                      <div className="space-y-2 max-h-64 overflow-y-auto">
                        {state.notifications.map((n) => (
                          <div
                            key={n.id}
                            className={`p-2 rounded-lg border text-xs flex items-start justify-between gap-2 ${
                              n.read
                                ? 'border-borderc bg-paper/50 text-muted'
                                : 'border-sage/40 bg-sage-soft/50 text-ink'
                            }`}
                          >
                            <div>
                              <p className="font-medium">{n.title}</p>
                              {n.detail && <p className="text-[11px] opacity-80">{n.detail}</p>}
                            </div>
                            <button
                              onClick={() =>
                                setState((prev) => ({
                                  ...prev,
                                  notifications: prev.notifications.filter((x) => x.id !== n.id),
                                }))
                              }
                              className="text-muted hover:text-danger"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Modo oscuro */}
              <button
                onClick={() => updateSettings({ darkMode: !state.settings.darkMode })}
                className="p-2 rounded-lg hover:bg-surface-2 text-muted hover:text-ink"
                title={state.settings.darkMode ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
                aria-label="Cambiar tema claro/oscuro"
              >
                {state.settings.darkMode ? (
                  <Sun className="w-4 h-4 text-gold" />
                ) : (
                  <Moon className="w-4 h-4" />
                )}
              </button>
            </div>
          </header>

          {/* Contenido */}
          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1380px] w-full mx-auto animate-page">
            {children}
          </main>
        </div>
      </div>

      {/* Modal de búsqueda global */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-start justify-center pt-20 p-4"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="card-paper w-full max-w-lg p-4 animate-page"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 border-b border-borderc pb-2 mb-3">
              <Search className="w-4 h-4 text-muted" />
              <input
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar tareas, eventos, materias, cursos, proyectos..."
                className="bg-transparent w-full outline-none text-sm text-ink"
              />
              <button
                onClick={() => setSearchOpen(false)}
                className="text-muted hover:text-ink"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {searchQuery.trim() === '' ? (
              <p className="text-xs text-muted py-4 text-center">
                Escribí para buscar en todo tu Diario.
              </p>
            ) : searchResults.length === 0 ? (
              <p className="text-xs text-muted py-4 text-center">
                No se encontraron resultados para “{searchQuery}”.
              </p>
            ) : (
              <div className="space-y-1 max-h-72 overflow-y-auto">
                {searchResults.map((res, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      setActiveSection(res.target);
                      setSearchOpen(false);
                      setSearchQuery('');
                    }}
                    className="w-full text-left px-3 py-2 rounded-lg hover:bg-surface-2 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-sm text-ink truncate">{res.title}</p>
                      {res.subtitle && (
                        <p className="text-[11px] text-muted truncate">{res.subtitle}</p>
                      )}
                    </div>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-accent-soft text-accent shrink-0">
                      {res.type}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
