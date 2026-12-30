import React, { useMemo, useState } from 'react';
import {
  Check,
  ExternalLink,
  FolderPlus,
  Map as MapIcon,
  Plus,
  Trash2,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import { Course } from '../types';
import { uid } from '../utils/helpers';
import { Badge, EmptyState, Modal, ProgressBar, SectionHeader } from '../components/ui';

function courseProgress(course: Course): number {
  if (course.topics.length === 0) return 0;
  const done = course.topics.filter((t) => t.done).length;
  return Math.round((done / course.topics.length) * 100);
}

export const RoadmapsView: React.FC = () => {
  const { state, setState, notify } = useApp();
  const [selectedCat, setSelectedCat] = useState<string>(
    state.roadmapCategories[0]?.id || ''
  );
  const [viewMode, setViewMode] = useState<'roadmap' | 'lista'>('roadmap');
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [courseModalOpen, setCourseModalOpen] = useState(false);
  const [topicInputs, setTopicInputs] = useState<Record<string, string>>({});

  // Nueva supra-clasificación
  const [catName, setCatName] = useState('');
  const [catColor, setCatColor] = useState('#5e735a');
  const [catDesc, setCatDesc] = useState('');

  // Nuevo curso
  const [cTitle, setCTitle] = useState('');
  const [cPlatform, setCPlatform] = useState('');
  const [cUrl, setCUrl] = useState('');
  const [cHours, setCHours] = useState('');
  const [cNotes, setCNotes] = useState('');
  const [cTopicsText, setCTopicsText] = useState('');

  const activeCategory = state.roadmapCategories.find((c) => c.id === selectedCat) || state.roadmapCategories[0];

  const categoryCourses = useMemo(
    () =>
      state.courses
        .filter((c) => c.categoryId === activeCategory?.id)
        .sort((a, b) => a.order - b.order),
    [state.courses, activeCategory]
  );

  const areaStats = useMemo(() => {
    const map: Record<string, { count: number; pct: number }> = {};
    for (const cat of state.roadmapCategories) {
      const list = state.courses.filter((c) => c.categoryId === cat.id);
      if (list.length === 0) {
        map[cat.id] = { count: 0, pct: 0 };
      } else {
        const avg = Math.round(
          list.reduce((acc, c) => acc + courseProgress(c), 0) / list.length
        );
        map[cat.id] = { count: list.length, pct: avg };
      }
    }
    return map;
  }, [state.roadmapCategories, state.courses]);

  const addCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    const id = uid('rm');
    setState((prev) => ({
      ...prev,
      roadmapCategories: [
        ...prev.roadmapCategories,
        { id, name: catName.trim(), color: catColor, description: catDesc.trim() || undefined },
      ],
    }));
    setSelectedCat(id);
    setCatName('');
    setCatDesc('');
    setCatModalOpen(false);
    notify('Nueva área de roadmap creada.');
  };

  const addCourse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cTitle.trim() || !activeCategory) return;
    const topics = cTopicsText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
      .map((title) => ({ id: uid('tp'), title, done: false }));
    const cleanUrl = cUrl.trim()
      ? /^https?:\/\//i.test(cUrl.trim())
        ? cUrl.trim()
        : `https://${cUrl.trim()}`
      : undefined;

    setState((prev) => ({
      ...prev,
      courses: [
        ...prev.courses,
        {
          id: uid('crs'),
          categoryId: activeCategory.id,
          title: cTitle.trim(),
          platform: cPlatform.trim() || undefined,
          url: cleanUrl,
          hours: cHours ? Number(cHours) : undefined,
          notes: cNotes.trim() || undefined,
          topics,
          order: categoryCourses.length,
        },
      ],
    }));
    setCTitle('');
    setCPlatform('');
    setCUrl('');
    setCHours('');
    setCNotes('');
    setCTopicsText('');
    setCourseModalOpen(false);
    notify('Curso agregado al roadmap.');
  };

  const toggleTopic = (courseId: string, topicId: string) => {
    setState((prev) => ({
      ...prev,
      courses: prev.courses.map((c) =>
        c.id === courseId
          ? {
              ...c,
              topics: c.topics.map((t) =>
                t.id === topicId ? { ...t, done: !t.done } : t
              ),
            }
          : c
      ),
    }));
  };

  const addTopicInline = (courseId: string) => {
    const text = (topicInputs[courseId] || '').trim();
    if (!text) return;
    setState((prev) => ({
      ...prev,
      courses: prev.courses.map((c) =>
        c.id === courseId
          ? { ...c, topics: [...c.topics, { id: uid('tp'), title: text, done: false }] }
          : c
      ),
    }));
    setTopicInputs((prev) => ({ ...prev, [courseId]: '' }));
  };

  const activeStats = activeCategory ? areaStats[activeCategory.id] : { count: 0, pct: 0 };

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Aprendizaje continuo"
        title="Roadmaps y cursos"
        subtitle="Clasificá tus cursos por área (Ciberseguridad, IA, Idiomas, Data o las que crees), marcá cada tema y visualizá tu camino de progreso."
        action={
          <>
            <button onClick={() => setCatModalOpen(true)} className="btn-ghost flex items-center gap-1.5">
              <FolderPlus className="w-4 h-4" /> Nueva área
            </button>
            <button onClick={() => setCourseModalOpen(true)} className="btn-primary flex items-center gap-1.5">
              <Plus className="w-4 h-4" /> Agregar curso
            </button>
          </>
        }
      />

      {/* Tarjetas de supra-clasificaciones */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {state.roadmapCategories.map((cat) => {
          const st = areaStats[cat.id] || { count: 0, pct: 0 };
          const active = activeCategory?.id === cat.id;
          return (
            <button
              key={cat.id}
              onClick={() => setSelectedCat(cat.id)}
              className={`card-paper p-4 text-left transition-all ${
                active ? 'ring-2 ring-sage bg-surface' : 'hover:bg-surface-2/40'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: cat.color }} />
                <span className="font-mono text-xs text-muted">{st.pct}%</span>
              </div>
              <div className="font-editorial text-xl font-semibold text-ink truncate">
                {cat.name}
              </div>
              <div className="text-[11px] text-muted mb-2">
                {st.count} {st.count === 1 ? 'curso' : 'cursos'}
              </div>
              <ProgressBar value={st.pct} color={cat.color} height="h-1.5" />
            </button>
          );
        })}
      </div>

      {/* Cabecera del área activa */}
      {activeCategory && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-borderc pb-3">
          <div>
            <h2 className="font-editorial text-3xl font-semibold text-ink flex items-center gap-2">
              <span
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: activeCategory.color }}
              />
              Roadmap de {activeCategory.name}
            </h2>
            {activeCategory.description && (
              <p className="text-xs text-muted mt-0.5">{activeCategory.description}</p>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Badge color={activeCategory.color}>{activeStats.pct}% del área</Badge>
            <div className="flex border border-borderc rounded-lg overflow-hidden text-xs">
              <button
                onClick={() => setViewMode('roadmap')}
                className={`px-3 py-1.5 ${
                  viewMode === 'roadmap' ? 'bg-accent text-surface dark:text-[#120f0c]' : 'bg-surface text-muted'
                }`}
              >
                Camino
              </button>
              <button
                onClick={() => setViewMode('lista')}
                className={`px-3 py-1.5 ${
                  viewMode === 'lista' ? 'bg-accent text-surface dark:text-[#120f0c]' : 'bg-surface text-muted'
                }`}
              >
                Tarjetas
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Contenido de cursos */}
      {categoryCourses.length === 0 ? (
        <EmptyState
          icon={<MapIcon className="w-8 h-8" />}
          title={`Todavía no hay cursos en ${activeCategory?.name || 'esta área'}`}
          description="Agregá tu primer curso con su enlace y temario (una línea por tema). El roadmap se construye automáticamente a medida que avanzás."
          action={
            <button onClick={() => setCourseModalOpen(true)} className="btn-sage">
              Agregar primer curso
            </button>
          }
        />
      ) : viewMode === 'roadmap' ? (
        /* VISUALIZADOR DE ROADMAP INTERACTIVO (nodos conectados) */
        <div className="relative pl-6 sm:pl-10 space-y-6 py-2">
          <div
            className="absolute left-[11px] sm:left-[19px] top-4 bottom-4 w-0.5 rounded-full"
            style={{ backgroundColor: `${activeCategory.color}40` }}
          />
          {categoryCourses.map((course, idx) => {
            const pct = courseProgress(course);
            const done = course.topics.length > 0 && pct === 100;
            return (
              <div key={course.id} className="relative">
                {/* Nodo */}
                <div
                  className="absolute -left-6 sm:-left-10 top-5 w-6 h-6 sm:w-8 sm:h-8 rounded-full border-2 flex items-center justify-center text-xs font-mono font-semibold bg-paper"
                  style={{
                    borderColor: activeCategory.color,
                    backgroundColor: done ? activeCategory.color : 'var(--bg-surface)',
                    color: done ? '#fff' : activeCategory.color,
                  }}
                >
                  {done ? <Check className="w-3.5 h-3.5" /> : idx + 1}
                </div>

                <div className="card-paper p-5 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-editorial text-2xl font-semibold text-ink">
                          {course.title}
                        </h3>
                        {course.platform && <Badge>{course.platform}</Badge>}
                        {course.hours && <Badge>{course.hours} hs</Badge>}
                      </div>
                      {course.notes && <p className="text-xs text-muted mt-1">{course.notes}</p>}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {course.url && (
                        <a
                          href={course.url}
                          target="_blank"
                          rel="noreferrer"
                          className="btn-ghost text-xs flex items-center gap-1 py-1 px-2.5"
                        >
                          <ExternalLink className="w-3.5 h-3.5" /> Abrir
                        </a>
                      )}
                      <button
                        onClick={() =>
                          setState((prev) => ({
                            ...prev,
                            courses: prev.courses.filter((x) => x.id !== course.id),
                          }))
                        }
                        className="p-1.5 text-muted hover:text-danger"
                        title="Eliminar curso"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs text-muted mb-1">
                      <span>
                        {course.topics.filter((t) => t.done).length} / {course.topics.length} temas completados
                      </span>
                      <span className="font-mono font-semibold text-ink">{pct}%</span>
                    </div>
                    <ProgressBar value={pct} color={activeCategory.color} />
                  </div>

                  {/* Temario interactivo */}
                  {course.topics.length > 0 && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5 pt-2">
                      {course.topics.map((tp) => (
                        <button
                          key={tp.id}
                          onClick={() => toggleTopic(course.id, tp.id)}
                          className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-borderc bg-paper/60 hover:bg-surface-2/60 text-left text-xs transition-colors"
                        >
                          <span
                            className="w-4 h-4 rounded border flex items-center justify-center shrink-0"
                            style={{
                              borderColor: tp.done ? activeCategory.color : 'var(--border-color)',
                              backgroundColor: tp.done ? activeCategory.color : 'transparent',
                              color: '#fff',
                            }}
                          >
                            {tp.done && <Check className="w-3 h-3" />}
                          </span>
                          <span className={tp.done ? 'line-through text-muted' : 'text-ink'}>
                            {tp.title}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Agregar tema rápido */}
                  <div className="flex gap-2 pt-2 border-t border-borderc/70">
                    <input
                      value={topicInputs[course.id] || ''}
                      onChange={(e) =>
                        setTopicInputs((prev) => ({ ...prev, [course.id]: e.target.value }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addTopicInline(course.id);
                        }
                      }}
                      placeholder="Agregar nuevo tema al temario..."
                      className="input-paper flex-1 text-xs py-1.5"
                    />
                    <button
                      onClick={() => addTopicInline(course.id)}
                      className="btn-ghost text-xs py-1.5"
                    >
                      + Tema
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Vista en tarjetas compactas */
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {categoryCourses.map((course) => {
            const pct = courseProgress(course);
            return (
              <div key={course.id} className="card-paper p-5 space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-editorial text-2xl font-semibold text-ink">{course.title}</h3>
                    <p className="text-xs text-muted">{course.platform || 'Curso online'}</p>
                  </div>
                  <span className="font-mono text-sm font-semibold" style={{ color: activeCategory.color }}>
                    {pct}%
                  </span>
                </div>
                <ProgressBar value={pct} color={activeCategory.color} />
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted">{course.topics.length} temas</span>
                  {course.url && (
                    <a href={course.url} target="_blank" rel="noreferrer" className="text-sage hover:underline flex items-center gap-1">
                      Ir al curso <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal nueva área */}
      <Modal open={catModalOpen} onClose={() => setCatModalOpen(false)} title="Nueva área de roadmap">
        <form onSubmit={addCategory} className="space-y-3">
          <div>
            <label className="text-xs text-muted block mb-1">Nombre</label>
            <input required value={catName} onChange={(e) => setCatName(e.target.value)} placeholder="Ej: Cloud, Redes, DevOps..." className="input-paper w-full" />
          </div>
          <div>
            <label className="text-xs text-muted block mb-1">Descripción breve</label>
            <input value={catDesc} onChange={(e) => setCatDesc(e.target.value)} placeholder="Objetivo de esta ruta..." className="input-paper w-full" />
          </div>
          <div>
            <label className="text-xs text-muted block mb-1">Color identificador</label>
            <input type="color" value={catColor} onChange={(e) => setCatColor(e.target.value)} className="w-12 h-10 rounded-lg border border-borderc bg-paper p-0.5" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setCatModalOpen(false)} className="btn-ghost">Cancelar</button>
            <button type="submit" className="btn-primary">Crear área</button>
          </div>
        </form>
      </Modal>

      {/* Modal nuevo curso */}
      <Modal
        open={courseModalOpen}
        onClose={() => setCourseModalOpen(false)}
        title={`Nuevo curso en ${activeCategory?.name || 'Roadmap'}`}
      >
        <form onSubmit={addCourse} className="space-y-3">
          <div>
            <label className="text-xs text-muted block mb-1">Nombre del curso</label>
            <input required value={cTitle} onChange={(e) => setCTitle(e.target.value)} placeholder="Ej: Introducción a Ciberseguridad" className="input-paper w-full" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-muted block mb-1">Plataforma</label>
              <input value={cPlatform} onChange={(e) => setCPlatform(e.target.value)} placeholder="Ej: Coursera, Udemy, YouTube" className="input-paper w-full" />
            </div>
            <div>
              <label className="text-xs text-muted block mb-1">Duración (hs)</label>
              <input type="number" value={cHours} onChange={(e) => setCHours(e.target.value)} placeholder="Opcional" className="input-paper w-full" />
            </div>
          </div>
          <div>
            <label className="text-xs text-muted block mb-1">Enlace rápido</label>
            <input value={cUrl} onChange={(e) => setCUrl(e.target.value)} placeholder="https://..." className="input-paper w-full" />
          </div>
          <div>
            <label className="text-xs text-muted block mb-1">Temario (uno por línea)</label>
            <textarea
              rows={4}
              value={cTopicsText}
              onChange={(e) => setCTopicsText(e.target.value)}
              placeholder={'Módulo 1: Fundamentos\nMódulo 2: Redes\nMódulo 3: Práctica'}
              className="input-paper w-full"
            />
          </div>
          <div>
            <label className="text-xs text-muted block mb-1">Notas</label>
            <input value={cNotes} onChange={(e) => setCNotes(e.target.value)} className="input-paper w-full" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setCourseModalOpen(false)} className="btn-ghost">Cancelar</button>
            <button type="submit" className="btn-sage">Guardar curso</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
