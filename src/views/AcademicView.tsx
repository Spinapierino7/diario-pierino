import React, { useMemo, useState } from 'react';
import { Award, BookOpen, CalendarClock, Check, ExternalLink, GraduationCap, Link2, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { AcademicExam, Subject } from '../types';
import { formatDateES, todayISO, uid } from '../utils/helpers';
import { Badge, EmptyState, ProgressBar, SectionHeader } from '../components/ui';

type AcTab = 'materias' | 'examenes' | 'notas' | 'apuntes';

const STATUS_LABEL: Record<Subject['status'], { label: string; color: string }> = {
  cursando: { label: 'Cursando', color: '#6f9fb8' },
  regular: { label: 'Regular', color: '#a68545' },
  aprobada: { label: 'Aprobada', color: '#5e735a' },
  pendiente: { label: 'Pendiente', color: '#7a7267' },
};

export const AcademicView: React.FC = () => {
  const { state, setState, notify } = useApp();
  const [tab, setTab] = useState<AcTab>('materias');

  // Materias
  const [subName, setSubName] = useState('');
  const [subProf, setSubProf] = useState('');
  const [subSched, setSubSched] = useState('');
  const [subYear, setSubYear] = useState('5to año');
  const [subUrl, setSubUrl] = useState('');
  const [editingUrlId, setEditingUrlId] = useState<string | null>(null);
  const [editingUrlVal, setEditingUrlVal] = useState('');

  const normalizeUrl = (raw: string): string | undefined => {
    const trimmed = raw.trim();
    if (!trimmed) return undefined;
    return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  };

  // Exámenes
  const [exSubj, setExSubj] = useState('');
  const [exTitle, setExTitle] = useState('');
  const [exType, setExType] = useState<AcademicExam['type']>('parcial');
  const [exDate, setExDate] = useState(todayISO());

  // Calificaciones
  const [grSubj, setGrSubj] = useState('');
  const [grInst, setGrInst] = useState('');
  const [grScore, setGrScore] = useState('');

  // Apuntes
  const [noteSubj, setNoteSubj] = useState('');
  const [noteTitle, setNoteTitle] = useState('');
  const [noteBody, setNoteBody] = useState('');

  const avg = useMemo(() => {
    if (state.grades.length === 0) return 0;
    return state.grades.reduce((acc, g) => acc + g.score, 0) / state.grades.length;
  }, [state.grades]);

  const approvedCount = state.subjects.filter((s) => s.status === 'aprobada').length;
  const pctApproved =
    state.subjects.length > 0 ? Math.round((approvedCount / state.subjects.length) * 100) : 0;

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Universidad Nacional del Sur · Ing. en Sistemas de Información"
        title="Espacio académico"
        subtitle="4to año completado — preparando 5to. Organizá materias, horarios, exámenes, notas y apuntes."
      />

      {/* Resumen */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="card-paper p-4">
          <div className="text-xs text-muted">Materias cargadas</div>
          <div className="font-editorial text-3xl font-semibold text-ink mt-1">{state.subjects.length}</div>
        </div>
        <div className="card-paper p-4">
          <div className="text-xs text-muted">Aprobadas</div>
          <div className="font-editorial text-3xl font-semibold text-sage mt-1">{approvedCount}</div>
        </div>
        <div className="card-paper p-4">
          <div className="text-xs text-muted">Promedio general</div>
          <div className="font-editorial text-3xl font-semibold text-accent mt-1">
            {state.grades.length > 0 ? avg.toFixed(2) : '—'}
          </div>
        </div>
        <div className="card-paper p-4 flex flex-col justify-between">
          <div className="flex justify-between text-xs text-muted">
            <span>Progreso cargado</span>
            <span className="font-mono text-ink">{pctApproved}%</span>
          </div>
          <ProgressBar value={pctApproved} />
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-borderc pb-3">
        {(
          [
            ['materias', 'Materias y horarios', <GraduationCap className="w-3.5 h-3.5" />],
            ['examenes', 'Exámenes y entregas', <CalendarClock className="w-3.5 h-3.5" />],
            ['notas', 'Calificaciones', <Award className="w-3.5 h-3.5" />],
            ['apuntes', 'Apuntes', <BookOpen className="w-3.5 h-3.5" />],
          ] as [AcTab, string, React.ReactNode][]
        ).map(([id, label, icon]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 border ${
              tab === id
                ? 'bg-accent text-surface dark:text-[#120f0c] border-accent'
                : 'bg-surface border-borderc text-muted hover:text-ink'
            }`}
          >
            {icon} {label}
          </button>
        ))}
      </div>

      {tab === 'materias' && (
        <div className="space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!subName.trim()) return;
              setState((prev) => ({
                ...prev,
                subjects: [
                  {
                    id: uid('sub'),
                    name: subName.trim(),
                    professor: subProf || undefined,
                    schedule: subSched || undefined,
                    year: subYear,
                    url: normalizeUrl(subUrl),
                    status: 'cursando',
                  },
                  ...prev.subjects,
                ],
              }));
              setSubName('');
              setSubProf('');
              setSubSched('');
              setSubUrl('');
              notify('Materia agregada.');
            }}
            className="card-paper p-4 grid grid-cols-1 sm:grid-cols-6 gap-2"
          >
            <input value={subName} onChange={(e) => setSubName(e.target.value)} placeholder="Materia (ej: Proyecto de Software)" className="input-paper sm:col-span-2" />
            <input value={subProf} onChange={(e) => setSubProf(e.target.value)} placeholder="Profesor/a" className="input-paper" />
            <input value={subSched} onChange={(e) => setSubSched(e.target.value)} placeholder="Horario (ej: Lun 18-21)" className="input-paper" />
            <input value={subUrl} onChange={(e) => setSubUrl(e.target.value)} placeholder="Link aula/Moodle (opcional)" className="input-paper" />
            <button type="submit" className="btn-sage flex items-center justify-center gap-1">
              <Plus className="w-4 h-4" /> Agregar
            </button>
          </form>
          {state.subjects.length === 0 ? (
            <EmptyState
              icon={<GraduationCap className="w-7 h-7" />}
              title="Cargá tus materias de la UNS"
              description="Agregá las materias de 5to año o finales pendientes para llevar horarios, links, exámenes y notas."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {state.subjects.map((s) => (
                <div key={s.id} className="card-paper p-4 flex flex-col gap-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-medium text-ink">{s.name}</h3>
                      <p className="text-xs text-muted">
                        {s.year || 'UNS'} {s.professor ? `· ${s.professor}` : ''}
                      </p>
                      {s.schedule && <p className="text-xs text-muted mt-0.5">{s.schedule}</p>}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {s.url && (
                        <a
                          href={s.url}
                          target="_blank"
                          rel="noreferrer"
                          className="btn-ghost text-xs flex items-center gap-1 py-1 px-2"
                          title="Abrir enlace de la materia"
                        >
                          <ExternalLink className="w-3.5 h-3.5" /> Abrir
                        </a>
                      )}
                      <button
                        onClick={() => {
                          setEditingUrlId(editingUrlId === s.id ? null : s.id);
                          setEditingUrlVal(s.url || '');
                        }}
                        className="p-1.5 rounded-lg hover:bg-surface-2 text-muted hover:text-ink"
                        title={s.url ? 'Editar link' : 'Agregar link'}
                      >
                        <Link2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() =>
                          setState((prev) => ({
                            ...prev,
                            subjects: prev.subjects.filter((x) => x.id !== s.id),
                          }))
                        }
                        className="p-1.5 text-muted hover:text-danger"
                        title="Eliminar materia"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  {editingUrlId === s.id && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const clean = normalizeUrl(editingUrlVal);
                        setState((prev) => ({
                          ...prev,
                          subjects: prev.subjects.map((x) =>
                            x.id === s.id ? { ...x, url: clean } : x
                          ),
                        }));
                        setEditingUrlId(null);
                        notify(clean ? 'Link de la materia guardado.' : 'Link quitado.');
                      }}
                      className="flex gap-2 pt-1"
                    >
                      <input
                        autoFocus
                        value={editingUrlVal}
                        onChange={(e) => setEditingUrlVal(e.target.value)}
                        placeholder="https://moodle.uns.edu.ar/..."
                        className="input-paper flex-1 text-xs py-1.5"
                      />
                      <button type="submit" className="btn-sage text-xs py-1 px-2.5">
                        Guardar
                      </button>
                    </form>
                  )}
                  <div className="flex items-center justify-between pt-2 border-t border-borderc">
                    <Badge color={STATUS_LABEL[s.status].color}>{STATUS_LABEL[s.status].label}</Badge>
                    <select
                      value={s.status}
                      onChange={(e) =>
                        setState((prev) => ({
                          ...prev,
                          subjects: prev.subjects.map((x) =>
                            x.id === s.id ? { ...x, status: e.target.value as Subject['status'] } : x
                          ),
                        }))
                      }
                      className="input-paper text-xs py-1"
                    >
                      <option value="cursando">Cursando</option>
                      <option value="regular">Regular</option>
                      <option value="aprobada">Aprobada</option>
                      <option value="pendiente">Pendiente</option>
                    </select>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'examenes' && (
        <div className="space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!exTitle.trim()) return;
              setState((prev) => ({
                ...prev,
                exams: [
                  ...prev.exams,
                  {
                    id: uid('ex'),
                    subjectId: exSubj,
                    title: exTitle.trim(),
                    type: exType,
                    date: exDate,
                    done: false,
                  },
                ],
              }));
              setExTitle('');
              notify('Fecha agregada (también aparece en Calendario).');
            }}
            className="card-paper p-4 grid grid-cols-1 sm:grid-cols-5 gap-2"
          >
            <input value={exTitle} onChange={(e) => setExTitle(e.target.value)} placeholder="Ej: 1er Parcial / Entrega TP2" className="input-paper sm:col-span-2" />
            <select value={exSubj} onChange={(e) => setExSubj(e.target.value)} className="input-paper">
              <option value="">Materia (opcional)</option>
              {state.subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <select value={exType} onChange={(e) => setExType(e.target.value as AcademicExam['type'])} className="input-paper">
              <option value="parcial">Parcial</option>
              <option value="final">Final</option>
              <option value="tp">TP</option>
              <option value="entrega">Entrega</option>
            </select>
            <div className="flex gap-2">
              <input type="date" value={exDate} onChange={(e) => setExDate(e.target.value)} className="input-paper flex-1" />
              <button type="submit" className="btn-primary">+</button>
            </div>
          </form>
          {state.exams.length === 0 ? (
            <EmptyState title="Sin exámenes próximos" description="Cuando tengas parciales, finales o entregas, cargalos acá para verlos también en el inicio y el calendario." />
          ) : (
            <div className="space-y-2">
              {[...state.exams]
                .sort((a, b) => a.date.localeCompare(b.date))
                .map((ex) => {
                  const sub = state.subjects.find((s) => s.id === ex.subjectId);
                  return (
                    <div key={ex.id} className="card-paper p-3.5 flex items-center justify-between gap-3">
                      <button
                        onClick={() =>
                          setState((prev) => ({
                            ...prev,
                            exams: prev.exams.map((x) => (x.id === ex.id ? { ...x, done: !x.done } : x)),
                          }))
                        }
                        className="flex items-center gap-3 text-left"
                      >
                        <span
                          className={`w-4 h-4 rounded border flex items-center justify-center ${
                            ex.done ? 'bg-sage border-sage text-white' : 'border-danger/60'
                          }`}
                        >
                          {ex.done && <Check className="w-3 h-3" />}
                        </span>
                        <div>
                          <div className={`text-sm font-medium ${ex.done ? 'line-through text-muted' : 'text-ink'}`}>
                            {ex.title}
                          </div>
                          <div className="text-xs text-muted">
                            {formatDateES(ex.date)} {sub ? `· ${sub.name}` : ''}
                          </div>
                        </div>
                      </button>
                      <div className="flex items-center gap-2">
                        <Badge variant={ex.done ? 'sage' : 'danger'}>{ex.type}</Badge>
                        <button
                          onClick={() =>
                            setState((prev) => ({
                              ...prev,
                              exams: prev.exams.filter((x) => x.id !== ex.id),
                            }))
                          }
                          className="text-muted hover:text-danger"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
            </div>
          )}
        </div>
      )}

      {tab === 'notas' && (
        <div className="space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!grInst.trim() || grScore === '') return;
              setState((prev) => ({
                ...prev,
                grades: [
                  {
                    id: uid('gr'),
                    subjectId: grSubj,
                    instance: grInst.trim(),
                    score: Number(grScore),
                    date: todayISO(),
                  },
                  ...prev.grades,
                ],
              }));
              setGrInst('');
              setGrScore('');
            }}
            className="card-paper p-4 grid grid-cols-1 sm:grid-cols-4 gap-2"
          >
            <input value={grInst} onChange={(e) => setGrInst(e.target.value)} placeholder="Instancia (ej: Final, Parcial 1)" className="input-paper" />
            <select value={grSubj} onChange={(e) => setGrSubj(e.target.value)} className="input-paper">
              <option value="">Materia</option>
              {state.subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <input type="number" step="0.5" min={0} max={10} value={grScore} onChange={(e) => setGrScore(e.target.value)} placeholder="Nota (0-10)" className="input-paper" />
            <button type="submit" className="btn-sage">Registrar</button>
          </form>
          {state.grades.length === 0 ? (
            <EmptyState title="Sin calificaciones registradas" description="Cargá tus notas para calcular el promedio automáticamente." />
          ) : (
            <div className="space-y-2">
              {state.grades.map((g) => {
                const sub = state.subjects.find((s) => s.id === g.subjectId);
                return (
                  <div key={g.id} className="card-paper p-3.5 flex items-center justify-between">
                    <div>
                      <div className="text-sm font-medium text-ink">{g.instance}</div>
                      <div className="text-xs text-muted">{sub?.name || 'General'} · {formatDateES(g.date)}</div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-lg font-semibold text-sage">{g.score}</span>
                      <button
                        onClick={() =>
                          setState((prev) => ({
                            ...prev,
                            grades: prev.grades.filter((x) => x.id !== g.id),
                          }))
                        }
                        className="text-muted hover:text-danger"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {tab === 'apuntes' && (
        <div className="space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!noteTitle.trim() || !noteBody.trim()) return;
              setState((prev) => ({
                ...prev,
                studyNotes: [
                  {
                    id: uid('sn'),
                    subjectId: noteSubj,
                    title: noteTitle.trim(),
                    content: noteBody.trim(),
                    updatedAt: new Date().toISOString(),
                  },
                  ...prev.studyNotes,
                ],
              }));
              setNoteTitle('');
              setNoteBody('');
            }}
            className="card-paper p-4 space-y-2"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input value={noteTitle} onChange={(e) => setNoteTitle(e.target.value)} placeholder="Título del apunte" className="input-paper" />
              <select value={noteSubj} onChange={(e) => setNoteSubj(e.target.value)} className="input-paper">
                <option value="">Materia</option>
                {state.subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <textarea rows={3} value={noteBody} onChange={(e) => setNoteBody(e.target.value)} placeholder="Escribí tu resumen, fórmulas o conceptos clave..." className="input-paper w-full" />
            <div className="flex justify-end">
              <button type="submit" className="btn-primary">Guardar apunte</button>
            </div>
          </form>
          {state.studyNotes.length === 0 ? (
            <EmptyState title="Cuaderno de apuntes vacío" description="Guardá resúmenes rápidos de clase o ideas para estudiar." />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {state.studyNotes.map((n) => {
                const sub = state.subjects.find((s) => s.id === n.subjectId);
                return (
                  <div key={n.id} className="card-paper p-4 space-y-2">
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="font-medium text-ink">{n.title}</h3>
                        <p className="text-[11px] text-muted">{sub?.name || 'General'}</p>
                      </div>
                      <button
                        onClick={() =>
                          setState((prev) => ({
                            ...prev,
                            studyNotes: prev.studyNotes.filter((x) => x.id !== n.id),
                          }))
                        }
                        className="text-muted hover:text-danger"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-xs text-ink/85 whitespace-pre-wrap">{n.content}</p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
