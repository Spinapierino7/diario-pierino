import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Briefcase,
  Calendar as CalendarIcon,
  Check,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Flame,
  GraduationCap,
  Heart,
  Map,
  Plus,
  Sparkles,
  StickyNote,
  Target,
  Trash2,
  Wallet,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import { SectionId } from '../types';
import { getQuoteOfTheDay } from '../data/quotes';
import {
  daysUntil,
  formatDateES,
  formatLongDate,
  getGreeting,
  todayISO,
  uid,
} from '../utils/helpers';
import { Badge, MateIcon, ProgressBar } from '../components/ui';

const QUICK_DESTINATIONS: { id: SectionId; label: string; desc: string; icon: React.ReactNode }[] = [
  { id: 'tasks', label: 'Tareas', desc: 'Pendientes de hoy', icon: <CheckSquare className="w-4 h-4" /> },
  { id: 'calendar', label: 'Calendario', desc: 'Eventos & ICS', icon: <CalendarIcon className="w-4 h-4" /> },
  { id: 'work', label: 'Corralón', desc: 'Web & publicaciones', icon: <Briefcase className="w-4 h-4" /> },
  { id: 'academic', label: 'UNS · Sistemas', desc: 'Materias & apuntes', icon: <GraduationCap className="w-4 h-4" /> },
  { id: 'roadmaps', label: 'Roadmaps', desc: 'Cursos & progreso', icon: <Map className="w-4 h-4" /> },
  { id: 'habits', label: 'Hábitos', desc: 'Rachas diarias', icon: <Flame className="w-4 h-4" /> },
  { id: 'finance', label: 'Finanzas', desc: 'Gastos en ARS', icon: <Wallet className="w-4 h-4" /> },
  { id: 'goals', label: 'Metas', desc: 'Wishlist & planes', icon: <Target className="w-4 h-4" /> },
  { id: 'personal', label: 'Personal', desc: 'Diario & recuerdos', icon: <Heart className="w-4 h-4" /> },
  { id: 'ai', label: 'Asistente IA', desc: 'Prompts & consultas', icon: <Sparkles className="w-4 h-4" /> },
];

export const HomeView: React.FC = () => {
  const { state, setState, setActiveSection, notify } = useApp();
  const [now, setNow] = useState(new Date());
  const [quickTask, setQuickTask] = useState('');
  const [newNote, setNewNote] = useState('');
  const [noteColor, setNoteColor] = useState<'crema' | 'salvia' | 'terracota' | 'celeste'>('crema');
  const [newCdTitle, setNewCdTitle] = useState('');
  const [newCdDate, setNewCdDate] = useState('');
  const [showCdForm, setShowCdForm] = useState(false);
  const [newScLabel, setNewScLabel] = useState('');
  const [newScUrl, setNewScUrl] = useState('');
  const [showScForm, setShowScForm] = useState(false);
  const [calCursor, setCalCursor] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const quote = useMemo(() => getQuoteOfTheDay(now), [now.toDateString()]);
  const today = todayISO();
  const greeting = getGreeting(now.getHours());
  const clock = now.toLocaleTimeString('es-AR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  const pendingTasks = state.tasks.filter((t) => !t.completed);
  const completedToday = state.tasks.filter(
    (t) => t.completed && (t.completedAt?.startsWith(today) || t.date === today)
  );
  const totalToday = state.tasks.filter((t) => t.date === today).length;
  const doneRate =
    state.tasks.length > 0
      ? Math.round((state.tasks.filter((t) => t.completed).length / state.tasks.length) * 100)
      : 0;

  const upcomingEvents = useMemo(
    () =>
      [...state.events]
        .filter((e) => e.date >= today)
        .sort((a, b) => a.date.localeCompare(b.date))
        .slice(0, 4),
    [state.events, today]
  );

  const upcomingExams = useMemo(
    () =>
      [...state.exams]
        .filter((e) => !e.done && e.date >= today)
        .sort((a, b) => a.date.localeCompare(b.date))
        .slice(0, 3),
    [state.exams, today]
  );

  const habitsDoneToday = state.habits.filter((h) => h.logs[today]).length;

  // Mini calendario
  const miniCal = useMemo(() => {
    const year = calCursor.getFullYear();
    const month = calCursor.getMonth();
    const firstDay = new Date(year, month, 1);
    const startWeekday = (firstDay.getDay() + 6) % 7; // lunes = 0
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: { day: number | null; iso?: string }[] = [];
    for (let i = 0; i < startWeekday; i++) cells.push({ day: null });
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({
        day: d,
        iso: `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
      });
    }
    return {
      label: calCursor.toLocaleDateString('es-AR', { month: 'long', year: 'numeric' }),
      cells,
    };
  }, [calCursor]);

  const addQuickTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTask.trim()) return;
    setState((prev) => ({
      ...prev,
      tasks: [
        {
          id: uid('task'),
          title: quickTask.trim(),
          date: today,
          priority: 'media',
          categoryId: prev.taskCategories[0]?.id || 'cat_personal',
          recurrence: 'ninguna',
          completed: false,
          createdAt: new Date().toISOString(),
        },
        ...prev.tasks,
      ],
    }));
    setQuickTask('');
    notify('Tarea agregada para hoy.');
  };

  const toggleTask = (id: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === id
          ? {
              ...t,
              completed: !t.completed,
              completedAt: !t.completed ? new Date().toISOString() : undefined,
            }
          : t
      ),
    }));
  };

  const addPostIt = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNote.trim()) return;
    setState((prev) => ({
      ...prev,
      postIts: [
        { id: uid('note'), text: newNote.trim(), color: noteColor, createdAt: new Date().toISOString() },
        ...prev.postIts,
      ],
    }));
    setNewNote('');
  };

  const addCountdown = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCdTitle.trim() || !newCdDate) return;
    setState((prev) => ({
      ...prev,
      countdowns: [
        ...prev.countdowns,
        { id: uid('cd'), title: newCdTitle.trim(), targetDate: newCdDate },
      ],
    }));
    setNewCdTitle('');
    setNewCdDate('');
    setShowCdForm(false);
  };

  const addShortcut = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newScLabel.trim() || !newScUrl.trim()) return;
    const url = /^https?:\/\//i.test(newScUrl.trim()) ? newScUrl.trim() : `https://${newScUrl.trim()}`;
    setState((prev) => ({
      ...prev,
      shortcuts: [...prev.shortcuts, { id: uid('sc'), label: newScLabel.trim(), url }],
    }));
    setNewScLabel('');
    setNewScUrl('');
    setShowScForm(false);
  };

  const postItStyles: Record<string, string> = {
    crema: 'bg-[#f4ebd4] border-[#dfd0ae] text-[#3a2d1f] dark:bg-[#2a2319] dark:border-[#443726] dark:text-[#ece2cf]',
    salvia: 'bg-[#dfe7da] border-[#bdccb5] text-[#283625] dark:bg-[#1e271c] dark:border-[#334230] dark:text-[#dde7da]',
    terracota: 'bg-[#f1deda] border-[#d9b6af] text-[#4e2621] dark:bg-[#2c1d1b] dark:border-[#4a2f2b] dark:text-[#efd9d5]',
    celeste: 'bg-[#dce7ee] border-[#b7ccd9] text-[#223542] dark:bg-[#19242c] dark:border-[#2d404e] dark:text-[#dce7ef]',
  };

  return (
    <div className="space-y-6">
      {/* Cabecera editorial */}
      <section className="card-paper p-6 sm:p-8 relative overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <p className="text-[11px] uppercase tracking-[0.22em] text-muted flex items-center gap-2">
              {state.settings.showArgDetails && <MateIcon className="w-3.5 h-3.5 text-sage" />}
              <span>{formatLongDate(now)}</span>
              {state.settings.showArgDetails && <span className="text-gold tracking-widest">★★★</span>}
            </p>
            <h1 className="font-editorial text-4xl sm:text-5xl font-semibold text-ink leading-tight">
              {greeting}, {state.settings.userName.split(' ')[0]}.
            </h1>
            <p className="text-base sm:text-lg text-muted font-editorial italic">
              ¿Qué vamos a hacer hoy? ¿A qué entraste?
            </p>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col items-start lg:items-end gap-2 shrink-0">
            <div className="font-mono text-2xl sm:text-3xl font-medium text-ink tracking-tight flex items-center gap-2">
              <Clock className="w-5 h-5 text-sage" />
              {clock}
            </div>
            <div className="flex flex-wrap gap-2">
              <Badge variant="danger">{pendingTasks.length} pendientes</Badge>
              <Badge variant="sage">{completedToday.length} hechas hoy</Badge>
              {state.habits.length > 0 && (
                <Badge variant="accent">
                  Hábitos {habitsDoneToday}/{state.habits.length}
                </Badge>
              )}
            </div>
          </div>
        </div>

        {/* Frase del día */}
        <blockquote className="mt-6 pt-4 border-t border-borderc/80 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1">
          <p className="font-editorial italic text-base sm:text-lg text-ink/90">
            “{quote.text}”
          </p>
          <footer className="text-xs text-muted shrink-0">
            — {quote.author}
            {quote.source ? `, ${quote.source}` : ''}
          </footer>
        </blockquote>
      </section>

      {/* Selector rápido: "¿A qué entraste hoy?" */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xs uppercase tracking-[0.2em] text-muted font-medium">
            Acceso directo · ¿A qué entraste hoy?
          </h2>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
          {QUICK_DESTINATIONS.filter(
            (d) => state.settings.visibleModules[d.id] !== false
          ).map((dest) => (
            <button
              key={dest.id}
              onClick={() => setActiveSection(dest.id)}
              className="card-paper p-3 text-left hover:border-sage hover:-translate-y-0.5 transition-all group"
            >
              <div className="flex items-center justify-between text-accent mb-2">
                {dest.icon}
                <ArrowUpRight className="w-3.5 h-3.5 text-muted opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
              <div className="text-sm font-medium text-ink">{dest.label}</div>
              <div className="text-[11px] text-muted truncate">{dest.desc}</div>
            </button>
          ))}
        </div>
      </section>

      {/* Grilla principal */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Columna principal (2/3) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Tareas pendientes + carga rápida */}
          <section className="card-paper p-5">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="font-editorial text-2xl font-semibold text-ink">
                  Tareas pendientes
                </h2>
                <p className="text-xs text-muted">
                  Marcá lo que vas terminando o anotá algo rápido para hoy.
                </p>
              </div>
              <button
                onClick={() => setActiveSection('tasks')}
                className="text-xs text-sage hover:underline"
              >
                Ver todas
              </button>
            </div>

            <form onSubmit={addQuickTask} className="flex gap-2 mb-4">
              <input
                value={quickTask}
                onChange={(e) => setQuickTask(e.target.value)}
                placeholder="Escribir una tarea rápida y apretar Enter..."
                className="input-paper flex-1"
              />
              <button type="submit" className="btn-sage flex items-center gap-1 shrink-0">
                <Plus className="w-4 h-4" />
                <span className="hidden sm:inline">Agregar</span>
              </button>
            </form>

            {pendingTasks.length === 0 ? (
              <div className="py-6 text-center text-sm text-muted border border-dashed border-borderc rounded-xl">
                No tenés pendientes cargados. Anotá tu próxima tarea arriba.
              </div>
            ) : (
              <ul className="space-y-2">
                {pendingTasks.slice(0, 7).map((task) => {
                  const cat = state.taskCategories.find((c) => c.id === task.categoryId);
                  return (
                    <li
                      key={task.id}
                      className="flex items-center gap-3 p-2.5 rounded-xl border border-borderc bg-paper/70 hover:bg-surface-2/50 transition-colors"
                    >
                      <button
                        onClick={() => toggleTask(task.id)}
                        className="w-5 h-5 rounded-md border border-danger/60 hover:bg-sage hover:border-sage flex items-center justify-center shrink-0 transition-colors"
                        aria-label="Completar tarea"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-ink truncate">{task.title}</p>
                        <div className="flex items-center gap-2 mt-0.5 text-[11px] text-muted">
                          <span>{formatDateES(task.date)}</span>
                          {task.time && <span>· {task.time}</span>}
                          {cat && <Badge color={cat.color}>{cat.name}</Badge>}
                        </div>
                      </div>
                      {task.priority === 'alta' && <Badge variant="danger">Alta</Badge>}
                    </li>
                  );
                })}
              </ul>
            )}

            {/* Indicador de progreso */}
            <div className="mt-4 pt-4 border-t border-borderc flex items-center justify-between gap-4">
              <div className="flex-1">
                <div className="flex justify-between text-xs text-muted mb-1">
                  <span>Progreso general de tareas</span>
                  <span className="font-mono">{doneRate}%</span>
                </div>
                <ProgressBar value={doneRate} />
              </div>
              <div className="text-right text-xs text-muted shrink-0">
                <div className="font-mono text-ink font-medium">{totalToday}</div>
                <div>para hoy</div>
              </div>
            </div>
          </section>

          {/* Post-it notes */}
          <section className="card-paper p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-editorial text-2xl font-semibold text-ink flex items-center gap-2">
                <StickyNote className="w-5 h-5 text-gold" />
                Notas rápidas
              </h2>
            </div>

            <form onSubmit={addPostIt} className="flex flex-col sm:flex-row gap-2 mb-4">
              <input
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
                placeholder="Anotá una idea, recordatorio o dato suelto..."
                className="input-paper flex-1"
              />
              <div className="flex items-center gap-1.5">
                {(['crema', 'salvia', 'terracota', 'celeste'] as const).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setNoteColor(c)}
                    className={`w-6 h-6 rounded-full border ${
                      c === 'crema'
                        ? 'bg-[#e9d8ab]'
                        : c === 'salvia'
                        ? 'bg-[#b9ccb0]'
                        : c === 'terracota'
                        ? 'bg-[#ddb0a8]'
                        : 'bg-[#aec8d8]'
                    } ${noteColor === c ? 'ring-2 ring-ink ring-offset-1' : ''}`}
                    title={c}
                  />
                ))}
                <button type="submit" className="btn-primary ml-1">
                  Fijar
                </button>
              </div>
            </form>

            {state.postIts.length === 0 ? (
              <p className="text-xs text-muted py-4 text-center">
                Todavía no pegaste ningún post-it.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {state.postIts.map((note) => (
                  <div
                    key={note.id}
                    className={`p-3 rounded-xl border text-sm relative group ${postItStyles[note.color]}`}
                  >
                    <p className="whitespace-pre-wrap pr-5">{note.text}</p>
                    <button
                      onClick={() =>
                        setState((prev) => ({
                          ...prev,
                          postIts: prev.postIts.filter((n) => n.id !== note.id),
                        }))
                      }
                      className="absolute top-2 right-2 opacity-60 hover:opacity-100"
                      title="Borrar nota"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Accesos directos personalizables */}
          <section className="card-paper p-5">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="font-editorial text-2xl font-semibold text-ink">
                  Mis accesos directos
                </h2>
                <p className="text-xs text-muted">Agregá tus sitios, aulas virtuales o herramientas.</p>
              </div>
              <button
                onClick={() => setShowScForm((v) => !v)}
                className="btn-ghost text-xs flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Agregar
              </button>
            </div>

            {showScForm && (
              <form onSubmit={addShortcut} className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-4">
                <input
                  value={newScLabel}
                  onChange={(e) => setNewScLabel(e.target.value)}
                  placeholder="Nombre (ej: Moodle UNS)"
                  className="input-paper"
                />
                <input
                  value={newScUrl}
                  onChange={(e) => setNewScUrl(e.target.value)}
                  placeholder="URL (ej: moodle.uns.edu.ar)"
                  className="input-paper"
                />
                <button type="submit" className="btn-sage">
                  Guardar acceso
                </button>
              </form>
            )}

            {state.shortcuts.length === 0 ? (
              <p className="text-xs text-muted py-3 text-center border border-dashed border-borderc rounded-xl">
                Sin accesos guardados todavía. Usá “Agregar” para sumar los tuyos.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {state.shortcuts.map((sc) => (
                  <div
                    key={sc.id}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-borderc bg-paper text-sm group"
                  >
                    <a
                      href={sc.url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-1.5 text-ink hover:text-sage"
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-muted" />
                      {sc.label}
                    </a>
                    <button
                      onClick={() =>
                        setState((prev) => ({
                          ...prev,
                          shortcuts: prev.shortcuts.filter((x) => x.id !== sc.id),
                        }))
                      }
                      className="text-muted hover:text-danger opacity-50 group-hover:opacity-100 ml-1"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Columna lateral (1/3) */}
        <div className="space-y-6">
          {/* Minicalendario */}
          <section className="card-paper p-4">
            <div className="flex items-center justify-between mb-3">
              <button
                onClick={() =>
                  setCalCursor((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1))
                }
                className="p-1 rounded hover:bg-surface-2 text-muted"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="font-editorial text-lg font-semibold capitalize text-ink">
                {miniCal.label}
              </span>
              <button
                onClick={() =>
                  setCalCursor((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1))
                }
                className="p-1 rounded hover:bg-surface-2 text-muted"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-7 gap-1 text-center text-[10px] text-muted mb-1">
              {['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((d) => (
                <div key={d}>{d}</div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1 text-center text-xs">
              {miniCal.cells.map((cell, i) => {
                if (!cell.day) return <div key={i} />;
                const isToday = cell.iso === today;
                const hasEvent = state.events.some((e) => e.date === cell.iso);
                const hasTask = state.tasks.some((t) => t.date === cell.iso && !t.completed);
                return (
                  <button
                    key={i}
                    onClick={() => setActiveSection('calendar')}
                    className={`h-8 rounded-lg flex flex-col items-center justify-center relative transition-colors ${
                      isToday
                        ? 'bg-accent text-surface dark:text-[#120f0c] font-semibold'
                        : 'hover:bg-surface-2 text-ink'
                    }`}
                  >
                    <span>{cell.day}</span>
                    {(hasEvent || hasTask) && !isToday && (
                      <span className="flex gap-0.5 absolute bottom-0.5">
                        {hasEvent && <span className="w-1 h-1 rounded-full bg-sage" />}
                        {hasTask && <span className="w-1 h-1 rounded-full bg-danger" />}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Próximos eventos y vencimientos */}
          <section className="card-paper p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-editorial text-xl font-semibold text-ink">Próximos</h3>
              <button
                onClick={() => setActiveSection('calendar')}
                className="text-xs text-sage hover:underline"
              >
                Calendario
              </button>
            </div>
            {upcomingEvents.length === 0 && upcomingExams.length === 0 ? (
              <p className="text-xs text-muted py-3 text-center">
                Sin eventos ni exámenes próximos.
              </p>
            ) : (
              <div className="space-y-2">
                {upcomingEvents.map((ev) => (
                  <div
                    key={ev.id}
                    className="p-2.5 rounded-lg border border-borderc bg-paper/70 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-ink truncate">{ev.title}</p>
                      <p className="text-muted">
                        {formatDateES(ev.date)} {ev.startTime ? `· ${ev.startTime}` : ''}
                      </p>
                    </div>
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: ev.color }}
                    />
                  </div>
                ))}
                {upcomingExams.map((ex) => (
                  <div
                    key={ex.id}
                    className="p-2.5 rounded-lg border border-danger/30 bg-danger-soft/40 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-ink truncate">{ex.title}</p>
                      <p className="text-muted">{formatDateES(ex.date)}</p>
                    </div>
                    <Badge variant="danger">{ex.type}</Badge>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Cuentas regresivas */}
          <section className="card-paper p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-editorial text-xl font-semibold text-ink">
                Cuentas regresivas
              </h3>
              <button
                onClick={() => setShowCdForm((v) => !v)}
                className="p-1 rounded hover:bg-surface-2 text-muted"
                title="Nueva cuenta regresiva"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
            {showCdForm && (
              <form onSubmit={addCountdown} className="space-y-2 mb-3">
                <input
                  value={newCdTitle}
                  onChange={(e) => setNewCdTitle(e.target.value)}
                  placeholder="Ej: Inicio de 5to año"
                  className="input-paper w-full"
                />
                <input
                  type="date"
                  value={newCdDate}
                  onChange={(e) => setNewCdDate(e.target.value)}
                  className="input-paper w-full"
                />
                <button type="submit" className="btn-primary w-full text-xs">
                  Guardar fecha
                </button>
              </form>
            )}
            {state.countdowns.length === 0 ? (
              <p className="text-xs text-muted py-3 text-center">
                Agregá fechas importantes con el botón +.
              </p>
            ) : (
              <div className="space-y-2">
                {state.countdowns.map((cd) => {
                  const days = daysUntil(cd.targetDate);
                  return (
                    <div
                      key={cd.id}
                      className="flex items-center justify-between p-2.5 rounded-lg border border-borderc bg-paper/70"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-ink truncate">{cd.title}</p>
                        <p className="text-[11px] text-muted">{formatDateES(cd.targetDate)}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono text-sm font-semibold text-sage">
                          {days === 0 ? '¡Hoy!' : days > 0 ? `${days}d` : `hace ${Math.abs(days)}d`}
                        </span>
                        <button
                          onClick={() =>
                            setState((prev) => ({
                              ...prev,
                              countdowns: prev.countdowns.filter((x) => x.id !== cd.id),
                            }))
                          }
                          className="text-muted hover:text-danger text-xs"
                        >
                          ×
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Resumen rápido de hábitos */}
          {state.habits.length > 0 && (
            <section className="card-paper p-4">
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-editorial text-xl font-semibold text-ink">Hoy en hábitos</h3>
                <button
                  onClick={() => setActiveSection('habits')}
                  className="text-xs text-sage hover:underline"
                >
                  Abrir
                </button>
              </div>
              <div className="space-y-1.5">
                {state.habits.slice(0, 5).map((h) => {
                  const done = !!h.logs[today];
                  return (
                    <button
                      key={h.id}
                      onClick={() =>
                        setState((prev) => ({
                          ...prev,
                          habits: prev.habits.map((x) =>
                            x.id === h.id
                              ? { ...x, logs: { ...x.logs, [today]: !done } }
                              : x
                          ),
                        }))
                      }
                      className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg border border-borderc hover:bg-surface-2/60 text-xs"
                    >
                      <span className={done ? 'line-through text-muted' : 'text-ink'}>
                        {h.name}
                      </span>
                      <span
                        className={`w-4 h-4 rounded flex items-center justify-center border ${
                          done
                            ? 'bg-sage border-sage text-white'
                            : 'border-borderc'
                        }`}
                      >
                        {done && <Check className="w-3 h-3" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
};
