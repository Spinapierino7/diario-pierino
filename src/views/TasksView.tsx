import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckSquare,
  Edit3,
  Plus,
  Repeat,
  Tag,
  Trash2,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import { Priority, Recurrence, Task } from '../types';
import { formatDateES, todayISO, uid } from '../utils/helpers';
import { Badge, EmptyState, Modal, ProgressBar, SectionHeader } from '../components/ui';

type FilterView = 'todas' | 'hoy' | 'semana' | 'mes' | 'pendientes' | 'historial';

function addDaysISO(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
    dt.getDate()
  ).padStart(2, '0')}`;
}

function nextRecurrenceDate(date: string, rec: Recurrence): string | null {
  if (rec === 'diaria') return addDaysISO(date, 1);
  if (rec === 'semanal') return addDaysISO(date, 7);
  if (rec === 'mensual') return addDaysISO(date, 30);
  return null;
}

export const TasksView: React.FC = () => {
  const { state, setState, notify } = useApp();
  const [view, setView] = useState<FilterView>('pendientes');
  const [catFilter, setCatFilter] = useState<string>('todas');
  const [modalOpen, setModalOpen] = useState(false);
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);

  // Formulario tarea
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [date, setDate] = useState(todayISO());
  const [time, setTime] = useState('');
  const [priority, setPriority] = useState<Priority>('media');
  const [categoryId, setCategoryId] = useState(state.taskCategories[0]?.id || '');
  const [recurrence, setRecurrence] = useState<Recurrence>('ninguna');

  // Nueva categoría
  const [newCatName, setNewCatName] = useState('');
  const [newCatColor, setNewCatColor] = useState('#5e735a');

  const today = todayISO();
  const weekEnd = addDaysISO(today, 7);
  const monthPrefix = today.slice(0, 7);

  const openNew = () => {
    setEditing(null);
    setTitle('');
    setNotes('');
    setDate(today);
    setTime('');
    setPriority('media');
    setCategoryId(state.taskCategories[0]?.id || '');
    setRecurrence('ninguna');
    setModalOpen(true);
  };

  const openEdit = (task: Task) => {
    setEditing(task);
    setTitle(task.title);
    setNotes(task.notes || '');
    setDate(task.date);
    setTime(task.time || '');
    setPriority(task.priority);
    setCategoryId(task.categoryId);
    setRecurrence(task.recurrence);
    setModalOpen(true);
  };

  const saveTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    if (editing) {
      setState((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) =>
          t.id === editing.id
            ? { ...t, title: title.trim(), notes, date, time: time || undefined, priority, categoryId, recurrence }
            : t
        ),
      }));
      notify('Tarea actualizada.');
    } else {
      setState((prev) => ({
        ...prev,
        tasks: [
          {
            id: uid('task'),
            title: title.trim(),
            notes: notes || undefined,
            date,
            time: time || undefined,
            priority,
            categoryId,
            recurrence,
            completed: false,
            createdAt: new Date().toISOString(),
          },
          ...prev.tasks,
        ],
      }));
      notify('Tarea creada.');
    }
    setModalOpen(false);
  };

  const toggleTask = (task: Task) => {
    const becomingDone = !task.completed;
    setState((prev) => {
      const updated = prev.tasks.map((t) =>
        t.id === task.id
          ? {
              ...t,
              completed: becomingDone,
              completedAt: becomingDone ? new Date().toISOString() : undefined,
            }
          : t
      );
      if (becomingDone && task.recurrence !== 'ninguna') {
        const nextDate = nextRecurrenceDate(task.date, task.recurrence);
        if (nextDate) {
          updated.unshift({
            ...task,
            id: uid('task'),
            date: nextDate,
            completed: false,
            completedAt: undefined,
            createdAt: new Date().toISOString(),
          });
        }
      }
      return { ...prev, tasks: updated };
    });
    if (becomingDone && task.recurrence !== 'ninguna') {
      notify('Completada. Se creó la próxima repetición.');
    }
  };

  const deleteTask = (id: string) => {
    setState((prev) => ({ ...prev, tasks: prev.tasks.filter((t) => t.id !== id) }));
    notify('Tarea eliminada.');
  };

  const addCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    setState((prev) => ({
      ...prev,
      taskCategories: [
        ...prev.taskCategories,
        { id: uid('cat'), name: newCatName.trim(), color: newCatColor },
      ],
    }));
    setNewCatName('');
    notify('Categoría agregada.');
  };

  const filtered = useMemo(() => {
    return state.tasks
      .filter((t) => {
        if (catFilter !== 'todas' && t.categoryId !== catFilter) return false;
        if (view === 'pendientes') return !t.completed;
        if (view === 'hoy') return t.date === today;
        if (view === 'semana') return t.date >= today && t.date <= weekEnd;
        if (view === 'mes') return t.date.startsWith(monthPrefix);
        if (view === 'historial') return t.completed;
        return true;
      })
      .sort((a, b) => {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        const pRank = { alta: 0, media: 1, baja: 2 };
        if (a.date !== b.date) return a.date.localeCompare(b.date);
        return pRank[a.priority] - pRank[b.priority];
      });
  }, [state.tasks, view, catFilter, today, weekEnd, monthPrefix]);

  const total = state.tasks.length;
  const done = state.tasks.filter((t) => t.completed).length;
  const pending = total - done;
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Organización diaria"
        title="Tareas y pendientes"
        subtitle="Priorizá tu día, organizá por categoría con colores y seguí tu historial."
        action={
          <>
            <button onClick={() => setCatModalOpen(true)} className="btn-ghost flex items-center gap-1.5">
              <Tag className="w-4 h-4" /> Categorías
            </button>
            <button onClick={openNew} className="btn-primary flex items-center gap-1.5">
              <Plus className="w-4 h-4" /> Nueva tarea
            </button>
          </>
        }
      />

      {/* KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="card-paper p-4">
          <div className="text-xs text-muted">Pendientes</div>
          <div className="font-editorial text-3xl font-semibold text-danger mt-1">{pending}</div>
        </div>
        <div className="card-paper p-4">
          <div className="text-xs text-muted">Completadas</div>
          <div className="font-editorial text-3xl font-semibold text-sage mt-1">{done}</div>
        </div>
        <div className="card-paper p-4">
          <div className="text-xs text-muted">Para hoy</div>
          <div className="font-editorial text-3xl font-semibold text-ink mt-1">
            {state.tasks.filter((t) => t.date === today).length}
          </div>
        </div>
        <div className="card-paper p-4 flex flex-col justify-between">
          <div className="flex justify-between text-xs text-muted">
            <span>Productividad</span>
            <span className="font-mono text-ink">{pct}%</span>
          </div>
          <ProgressBar value={pct} height="h-2.5" />
        </div>
      </div>

      {/* Filtros */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ['pendientes', 'Pendientes'],
              ['hoy', 'Hoy'],
              ['semana', 'Semana'],
              ['mes', 'Mes'],
              ['todas', 'Todas'],
              ['historial', 'Historial'],
            ] as [FilterView, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setView(id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                view === id
                  ? 'bg-accent text-surface dark:text-[#120f0c] border-accent'
                  : 'bg-surface border-borderc text-muted hover:text-ink'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="input-paper text-xs"
        >
          <option value="todas">Todas las categorías</option>
          {state.taskCategories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {/* Lista */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={<CheckSquare className="w-8 h-8" />}
          title="No hay tareas en esta vista"
          description="Creá una nueva tarea con fecha, prioridad y categoría para empezar a organizar tu jornada."
          action={
            <button onClick={openNew} className="btn-sage">
              Crear primera tarea
            </button>
          }
        />
      ) : (
        <div className="space-y-2.5">
          {filtered.map((task) => {
            const cat = state.taskCategories.find((c) => c.id === task.categoryId);
            const overdue = !task.completed && task.date < today;
            return (
              <div
                key={task.id}
                className={`card-paper p-3.5 flex items-start gap-3 transition-opacity ${
                  task.completed ? 'opacity-65' : ''
                }`}
              >
                <button
                  onClick={() => toggleTask(task)}
                  className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                    task.completed
                      ? 'bg-sage border-sage text-white'
                      : 'border-danger/60 hover:border-sage'
                  }`}
                >
                  {task.completed && <Check className="w-3.5 h-3.5" />}
                </button>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`text-sm font-medium ${
                        task.completed ? 'line-through text-muted' : 'text-ink'
                      }`}
                    >
                      {task.title}
                    </span>
                    {cat && <Badge color={cat.color}>{cat.name}</Badge>}
                    {task.priority === 'alta' && !task.completed && <Badge variant="danger">Alta</Badge>}
                    {task.priority === 'baja' && !task.completed && <Badge>Baja</Badge>}
                    {task.recurrence !== 'ninguna' && (
                      <span className="inline-flex items-center gap-1 text-[11px] text-muted">
                        <Repeat className="w-3 h-3" /> {task.recurrence}
                      </span>
                    )}
                  </div>
                  {task.notes && <p className="text-xs text-muted mt-1">{task.notes}</p>}
                  <div className="flex items-center gap-2 mt-1.5 text-[11px] text-muted">
                    <span className={overdue ? 'text-danger font-medium' : ''}>
                      {formatDateES(task.date)} {overdue ? '(vencida)' : ''}
                    </span>
                    {task.time && <span>· {task.time} hs</span>}
                    {task.completedAt && (
                      <span>· Hecha {new Date(task.completedAt).toLocaleDateString('es-AR')}</span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => openEdit(task)}
                    className="p-1.5 rounded-lg hover:bg-surface-2 text-muted hover:text-ink"
                    title="Editar"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => deleteTask(task.id)}
                    className="p-1.5 rounded-lg hover:bg-danger-soft text-muted hover:text-danger"
                    title="Eliminar"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Tarea */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Editar tarea' : 'Nueva tarea'}
      >
        <form onSubmit={saveTask} className="space-y-3">
          <div>
            <label className="text-xs text-muted block mb-1">Título</label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej: Terminar sección de catálogo del corralón"
              className="input-paper w-full"
            />
          </div>
          <div>
            <label className="text-xs text-muted block mb-1">Notas</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Detalles opcionales..."
              className="input-paper w-full"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-muted block mb-1">Fecha</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="input-paper w-full"
              />
            </div>
            <div>
              <label className="text-xs text-muted block mb-1">Horario (opcional)</label>
              <input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="input-paper w-full"
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-xs text-muted block mb-1">Prioridad</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as Priority)}
                className="input-paper w-full"
              >
                <option value="alta">Alta</option>
                <option value="media">Media</option>
                <option value="baja">Baja</option>
              </select>
            </div>
            <div>
              <label className="text-xs text-muted block mb-1">Categoría</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="input-paper w-full"
              >
                {state.taskCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs text-muted block mb-1">Repetir</label>
              <select
                value={recurrence}
                onChange={(e) => setRecurrence(e.target.value as Recurrence)}
                className="input-paper w-full"
              >
                <option value="ninguna">No repetir</option>
                <option value="diaria">Diaria</option>
                <option value="semanal">Semanal</option>
                <option value="mensual">Mensual</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-ghost">
              Cancelar
            </button>
            <button type="submit" className="btn-primary">
              {editing ? 'Guardar cambios' : 'Crear tarea'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Categorías */}
      <Modal
        open={catModalOpen}
        onClose={() => setCatModalOpen(false)}
        title="Categorías de tareas"
      >
        <form onSubmit={addCategory} className="flex gap-2 mb-4">
          <input
            value={newCatName}
            onChange={(e) => setNewCatName(e.target.value)}
            placeholder="Nueva categoría..."
            className="input-paper flex-1"
          />
          <input
            type="color"
            value={newCatColor}
            onChange={(e) => setNewCatColor(e.target.value)}
            className="w-10 h-10 rounded-lg border border-borderc bg-paper p-0.5 cursor-pointer"
          />
          <button type="submit" className="btn-sage">
            Agregar
          </button>
        </form>
        <div className="space-y-2">
          {state.taskCategories.map((c) => (
            <div
              key={c.id}
              className="flex items-center justify-between p-2.5 rounded-lg border border-borderc bg-paper"
            >
              <div className="flex items-center gap-2">
                <span className="w-3.5 h-3.5 rounded-full" style={{ backgroundColor: c.color }} />
                <span className="text-sm text-ink">{c.name}</span>
              </div>
              {state.taskCategories.length > 1 && (
                <button
                  onClick={() =>
                    setState((prev) => ({
                      ...prev,
                      taskCategories: prev.taskCategories.filter((x) => x.id !== c.id),
                    }))
                  }
                  className="text-muted hover:text-danger text-xs"
                >
                  Eliminar
                </button>
              )}
            </div>
          ))}
        </div>
      </Modal>
    </div>
  );
};
