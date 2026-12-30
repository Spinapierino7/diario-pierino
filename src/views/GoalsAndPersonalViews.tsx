import React, { useState } from 'react';
import { Heart, Plus, Target, Trash2 } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { GoalItem, PersonalEntry } from '../types';
import { formatDateES, todayISO, uid } from '../utils/helpers';
import { Badge, EmptyState, ProgressBar, SectionHeader } from '../components/ui';

export const GoalsView: React.FC = () => {
  const { state, setState, notify } = useApp();
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState<GoalItem['kind']>('meta');
  const [horizon, setHorizon] = useState<GoalItem['horizon']>('corto');
  const [targetDate, setTargetDate] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [notes, setNotes] = useState('');

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setState((prev) => ({
      ...prev,
      goals: [
        {
          id: uid('goal'),
          title: title.trim(),
          kind,
          horizon,
          progress: 0,
          targetDate: targetDate || undefined,
          imageUrl: imageUrl.trim() || undefined,
          notes: notes.trim() || undefined,
        },
        ...prev.goals,
      ],
    }));
    setTitle('');
    setImageUrl('');
    setNotes('');
    notify('Objetivo agregado.');
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Visión y proyectos"
        title="Metas, Wishlist y Vision Board"
        subtitle="Registrá objetivos a corto, mediano y largo plazo, viajes, compras deseadas e imágenes de inspiración."
      />

      <form onSubmit={add} className="card-paper p-4 grid grid-cols-1 sm:grid-cols-6 gap-2.5">
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Objetivo, viaje o compra deseada..." className="input-paper sm:col-span-2" />
        <select value={kind} onChange={(e) => setKind(e.target.value as GoalItem['kind'])} className="input-paper">
          <option value="meta">Meta</option>
          <option value="wishlist">Wishlist</option>
          <option value="viaje">Viaje</option>
          <option value="proyecto">Proyecto</option>
        </select>
        <select value={horizon} onChange={(e) => setHorizon(e.target.value as GoalItem['horizon'])} className="input-paper">
          <option value="corto">Corto plazo</option>
          <option value="mediano">Mediano plazo</option>
          <option value="largo">Largo plazo</option>
        </select>
        <input type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} className="input-paper" />
        <button type="submit" className="btn-sage flex items-center justify-center gap-1">
          <Plus className="w-4 h-4" /> Sumar
        </button>
        <input value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} placeholder="URL de imagen para Vision Board (opcional)" className="input-paper sm:col-span-3" />
        <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Notas / por qué importa (opcional)" className="input-paper sm:col-span-3" />
      </form>

      {state.goals.length === 0 ? (
        <EmptyState
          icon={<Target className="w-8 h-8" />}
          title="Tu vision board está listo"
          description="Agregá metas personales, viajes o proyectos para seguir su progreso."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {state.goals.map((g) => (
            <div key={g.id} className="card-paper overflow-hidden flex flex-col">
              {g.imageUrl && (
                <img src={g.imageUrl} alt={g.title} className="w-full h-36 object-cover border-b border-borderc" />
              )}
              <div className="p-4 flex-1 flex flex-col gap-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-editorial text-xl font-semibold text-ink">{g.title}</h3>
                    <div className="flex flex-wrap gap-1.5 mt-1">
                      <Badge variant="accent">{g.kind}</Badge>
                      <Badge>{g.horizon} plazo</Badge>
                    </div>
                  </div>
                  <button
                    onClick={() =>
                      setState((prev) => ({
                        ...prev,
                        goals: prev.goals.filter((x) => x.id !== g.id),
                      }))
                    }
                    className="text-muted hover:text-danger"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                {g.notes && <p className="text-xs text-muted">{g.notes}</p>}
                {g.targetDate && <p className="text-[11px] text-muted">Meta: {formatDateES(g.targetDate)}</p>}
                <div className="mt-auto pt-2">
                  <div className="flex justify-between text-xs text-muted mb-1">
                    <span>Progreso</span>
                    <span className="font-mono">{g.progress}%</span>
                  </div>
                  <ProgressBar value={g.progress} />
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={g.progress}
                    onChange={(e) =>
                      setState((prev) => ({
                        ...prev,
                        goals: prev.goals.map((x) =>
                          x.id === g.id ? { ...x, progress: Number(e.target.value) } : x
                        ),
                      }))
                    }
                    className="w-full mt-2 accent-[#5e735a]"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const PersonalView: React.FC = () => {
  const { state, setState, notify } = useApp();
  const [filter, setFilter] = useState<'todas' | PersonalEntry['kind']>('todas');
  const [kind, setKind] = useState<PersonalEntry['kind']>('diario');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [date, setDate] = useState(todayISO());
  const [imageUrl, setImageUrl] = useState('');

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() && !content.trim()) return;
    setState((prev) => ({
      ...prev,
      personalEntries: [
        {
          id: uid('pe'),
          kind,
          title: title.trim() || 'Nota personal',
          content: content.trim(),
          date,
          imageUrl: imageUrl.trim() || undefined,
        },
        ...prev.personalEntries,
      ],
    }));
    setTitle('');
    setContent('');
    setImageUrl('');
    notify('Guardado en tu espacio personal.');
  };

  const list = state.personalEntries.filter((p) => filter === 'todas' || p.kind === filter);

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Privado · Solo en tu dispositivo"
        title="Espacio personal"
        subtitle="Diario íntimo, recuerdos, cartas, fotografías, cumpleaños y fechas importantes."
      />

      <form onSubmit={add} className="card-paper p-4 space-y-2.5">
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
          <select value={kind} onChange={(e) => setKind(e.target.value as PersonalEntry['kind'])} className="input-paper">
            <option value="diario">Diario personal</option>
            <option value="recuerdo">Recuerdo</option>
            <option value="carta">Carta / mensaje</option>
            <option value="fecha_importante">Aniversario / cumpleaños</option>
          </select>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Título" className="input-paper sm:col-span-2" />
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="input-paper" />
        </div>
        <textarea rows={3} value={content} onChange={(e) => setContent(e.target.value)} placeholder="Escribí libremente..." className="input-paper w-full" />
        <div className="flex flex-col sm:flex-row gap-2">
          <input value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} placeholder="URL de fotografía (opcional)" className="input-paper flex-1" />
          <button type="submit" className="btn-primary">Guardar entrada</button>
        </div>
      </form>

      <div className="flex flex-wrap gap-1.5">
        {(
          [
            ['todas', 'Todas'],
            ['diario', 'Diario'],
            ['recuerdo', 'Recuerdos'],
            ['carta', 'Cartas'],
            ['fecha_importante', 'Fechas importantes'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            onClick={() => setFilter(id)}
            className={`px-3 py-1.5 rounded-lg text-xs border ${
              filter === id
                ? 'bg-accent text-surface dark:text-[#120f0c] border-accent'
                : 'bg-surface border-borderc text-muted hover:text-ink'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {list.length === 0 ? (
        <EmptyState
          icon={<Heart className="w-8 h-8" />}
          title="Un lugar tranquilo para guardar tus cosas"
          description="Todo lo que escribís aquí queda almacenado de forma local en tu navegador."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {list.map((entry) => (
            <div key={entry.id} className="card-paper overflow-hidden flex flex-col">
              {entry.imageUrl && (
                <img src={entry.imageUrl} alt={entry.title} className="w-full h-44 object-cover border-b border-borderc" />
              )}
              <div className="p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-editorial text-2xl font-semibold text-ink">{entry.title}</h3>
                    <div className="flex items-center gap-2 text-xs text-muted">
                      <span>{formatDateES(entry.date)}</span>
                      <Badge>{entry.kind.replace('_', ' ')}</Badge>
                    </div>
                  </div>
                  <button
                    onClick={() =>
                      setState((prev) => ({
                        ...prev,
                        personalEntries: prev.personalEntries.filter((x) => x.id !== entry.id),
                      }))
                    }
                    className="text-muted hover:text-danger"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-sm text-ink/90 whitespace-pre-wrap leading-relaxed">{entry.content}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
