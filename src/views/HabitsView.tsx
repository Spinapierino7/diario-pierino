import React, { useState } from 'react';
import { Check, Flame, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { getLastNDays, getStreak, todayISO, uid } from '../utils/helpers';
import { EmptyState, ProgressBar, SectionHeader } from '../components/ui';

export const HabitsView: React.FC = () => {
  const { state, setState, notify } = useApp();
  const [name, setName] = useState('');
  const [color, setColor] = useState('#5e735a');
  const [goal, setGoal] = useState(5);
  const [range, setRange] = useState<7 | 30>(7);

  const today = todayISO();
  const days = getLastNDays(range);

  const addHabit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setState((prev) => ({
      ...prev,
      habits: [
        ...prev.habits,
        {
          id: uid('hab'),
          name: name.trim(),
          color,
          goalPerWeek: goal,
          logs: {},
          createdAt: new Date().toISOString(),
        },
      ],
    }));
    setName('');
    notify('Hábito agregado.');
  };

  const toggleLog = (habitId: string, iso: string) => {
    setState((prev) => ({
      ...prev,
      habits: prev.habits.map((h) =>
        h.id === habitId
          ? { ...h, logs: { ...h.logs, [iso]: !h.logs[iso] } }
          : h
      ),
    }));
  };

  const todayDone = state.habits.filter((h) => h.logs[today]).length;
  const todayPct = state.habits.length ? Math.round((todayDone / state.habits.length) * 100) : 0;

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Constancia diaria"
        title="Habit Tracker"
        subtitle="Seguí tus hábitos diarios, cuidá las rachas y mirá tu progreso semanal o mensual."
        action={
          <div className="flex border border-borderc rounded-lg overflow-hidden text-xs">
            <button
              onClick={() => setRange(7)}
              className={`px-3 py-1.5 ${range === 7 ? 'bg-accent text-surface dark:text-[#120f0c]' : 'bg-surface text-muted'}`}
            >
              7 días
            </button>
            <button
              onClick={() => setRange(30)}
              className={`px-3 py-1.5 ${range === 30 ? 'bg-accent text-surface dark:text-[#120f0c]' : 'bg-surface text-muted'}`}
            >
              30 días
            </button>
          </div>
        }
      />

      {/* Crear hábito */}
      <form onSubmit={addHabit} className="card-paper p-4 flex flex-col sm:flex-row gap-2.5">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Ej: Leer 20 minutos, entrenar, estudiar inglés..."
          className="input-paper flex-1"
        />
        <select value={goal} onChange={(e) => setGoal(Number(e.target.value))} className="input-paper sm:w-36">
          {[3, 4, 5, 6, 7].map((n) => (
            <option key={n} value={n}>
              Meta: {n} d/sem
            </option>
          ))}
        </select>
        <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="w-10 h-10 rounded-lg border border-borderc bg-paper p-0.5" />
        <button type="submit" className="btn-sage flex items-center justify-center gap-1">
          <Plus className="w-4 h-4" /> Sumar
        </button>
      </form>

      {/* Progreso de hoy */}
      {state.habits.length > 0 && (
        <div className="card-paper p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-xs text-muted">Cumplimiento de hoy</div>
            <div className="font-editorial text-2xl font-semibold text-ink">
              {todayDone} de {state.habits.length} hábitos completados
            </div>
          </div>
          <div className="w-full sm:w-64">
            <div className="flex justify-between text-xs font-mono text-muted mb-1">
              <span>Progreso</span>
              <span>{todayPct}%</span>
            </div>
            <ProgressBar value={todayPct} height="h-2.5" />
          </div>
        </div>
      )}

      {state.habits.length === 0 ? (
        <EmptyState
          icon={<Flame className="w-8 h-8" />}
          title="Empezá con 1 o 2 hábitos"
          description="No hace falta llenar la lista. Sumá los que realmente querés sostener cada semana."
        />
      ) : (
        <div className="space-y-3">
          {state.habits.map((h) => {
            const streak = getStreak(h.logs);
            const doneInRange = days.filter((d) => h.logs[d]).length;
            const pct = Math.round((doneInRange / days.length) * 100);
            return (
              <div key={h.id} className="card-paper p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="w-3 h-3 rounded-full" style={{ backgroundColor: h.color }} />
                    <h3 className="font-medium text-ink">{h.name}</h3>
                    <span className="text-xs text-muted">Meta {h.goalPerWeek}/sem</span>
                  </div>
                  <div className="flex items-center gap-3 text-xs">
                    <span className="inline-flex items-center gap-1 font-mono text-accent">
                      <Flame className="w-3.5 h-3.5" /> {streak}d racha
                    </span>
                    <span className="font-mono text-muted">{pct}%</span>
                    <button
                      onClick={() =>
                        setState((prev) => ({
                          ...prev,
                          habits: prev.habits.filter((x) => x.id !== h.id),
                        }))
                      }
                      className="text-muted hover:text-danger"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className={`grid gap-1.5 ${range === 7 ? 'grid-cols-7' : 'grid-cols-10 sm:grid-cols-15'}`}>
                  {days.map((iso) => {
                    const checked = !!h.logs[iso];
                    const dayNum = iso.slice(8);
                    const isToday = iso === today;
                    return (
                      <button
                        key={iso}
                        onClick={() => toggleLog(h.id, iso)}
                        title={iso}
                        className={`h-9 rounded-lg border flex flex-col items-center justify-center text-[10px] transition-colors ${
                          isToday ? 'ring-1 ring-ink/50' : ''
                        }`}
                        style={{
                          borderColor: checked ? h.color : 'var(--border-color)',
                          backgroundColor: checked ? h.color : 'var(--bg-paper)',
                          color: checked ? '#fff' : 'var(--text-muted)',
                        }}
                      >
                        {checked ? <Check className="w-3.5 h-3.5" /> : <span>{dayNum}</span>}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
