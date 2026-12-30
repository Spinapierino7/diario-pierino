import React, { useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Info,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import { CalendarEvent } from '../types';
import { downloadFile, formatDateES, todayISO, uid } from '../utils/helpers';
import { exportEventsToICS, parseICSToEvents } from '../utils/ics';
import { Badge, Modal, SectionHeader } from '../components/ui';

type CalView = 'mes' | 'semana' | 'dia';

const CAT_COLORS: Record<CalendarEvent['category'], { label: string; color: string }> = {
  personal: { label: 'Personal', color: '#a68545' },
  uni: { label: 'Universidad (UNS)', color: '#5e735a' },
  corralon: { label: 'Corralón / Web', color: '#6f4e37' },
  publicacion: { label: 'Publicación redes', color: '#6f9fb8' },
  examen: { label: 'Examen / Entrega', color: '#9c4a42' },
  otro: { label: 'Otro', color: '#7a7267' },
};

function toISO(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

export const CalendarView: React.FC = () => {
  const { state, setState, notify } = useApp();
  const [view, setView] = useState<CalView>('mes');
  const [cursor, setCursor] = useState(() => new Date());
  const [selectedDate, setSelectedDate] = useState(todayISO());
  const [modalOpen, setModalOpen] = useState(false);
  const [syncInfoOpen, setSyncInfoOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState('');
  const [date, setDate] = useState(todayISO());
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [category, setCategory] = useState<CalendarEvent['category']>('corralon');
  const [location, setLocation] = useState('');
  const [reminder, setReminder] = useState('');
  const [notes, setNotes] = useState('');

  const today = todayISO();

  const openNew = (targetDate?: string) => {
    setTitle('');
    setDate(targetDate || selectedDate || today);
    setStartTime('');
    setEndTime('');
    setCategory('corralon');
    setLocation('');
    setReminder('');
    setNotes('');
    setModalOpen(true);
  };

  const addEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setState((prev) => ({
      ...prev,
      events: [
        ...prev.events,
        {
          id: uid('ev'),
          title: title.trim(),
          date,
          startTime: startTime || undefined,
          endTime: endTime || undefined,
          category,
          color: CAT_COLORS[category].color,
          location: location || undefined,
          reminder: reminder || undefined,
          notes: notes || undefined,
          source: 'manual',
        },
      ],
    }));
    setModalOpen(false);
    notify('Evento guardado en el calendario.');
  };

  const handleExportICS = () => {
    if (state.events.length === 0) {
      notify('No hay eventos para exportar.');
      return;
    }
    downloadFile('diario-calendario.ics', exportEventsToICS(state.events), 'text/calendar;charset=utf-8');
    notify('Archivo .ics exportado (compatible con Outlook, Google y Apple).');
  };

  const handleImportICS = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const imported = parseICSToEvents(text);
    if (imported.length === 0) {
      notify('No se encontraron eventos válidos en ese archivo .ics.');
      return;
    }
    let added = 0;
    setState((prev) => {
      const existingKeys = new Set(
        prev.events.map((ev) => ev.uid || `${ev.title.toLowerCase()}|${ev.date}|${ev.startTime || ''}`)
      );
      const unique = imported.filter((ev) => {
        const key = ev.uid || `${ev.title.toLowerCase()}|${ev.date}|${ev.startTime || ''}`;
        if (existingKeys.has(key)) return false;
        existingKeys.add(key);
        return true;
      });
      added = unique.length;
      return { ...prev, events: [...prev.events, ...unique] };
    });
    notify(`Importados ${added} evento(s) nuevos (duplicados omitidos).`);
    e.target.value = '';
  };

  // Combinar eventos + publicaciones del corralón + exámenes para vista unificada
  const combinedByDate = useMemo(() => {
    const map: Record<string, { id: string; title: string; color: string; time?: string; kind: string; raw?: CalendarEvent }[]> = {};
    const push = (d: string, item: { id: string; title: string; color: string; time?: string; kind: string; raw?: CalendarEvent }) => {
      if (!map[d]) map[d] = [];
      map[d].push(item);
    };
    state.events.forEach((ev) =>
      push(ev.date, { id: ev.id, title: ev.title, color: ev.color, time: ev.startTime, kind: 'evento', raw: ev })
    );
    state.contentPosts.forEach((p) =>
      push(p.date, { id: p.id, title: `[${p.channel}] ${p.title}`, color: '#6f9fb8', kind: 'publicacion' })
    );
    state.exams.forEach((ex) =>
      push(ex.date, { id: ex.id, title: `Examen: ${ex.title}`, color: '#9c4a42', kind: 'examen' })
    );
    return map;
  }, [state.events, state.contentPosts, state.exams]);

  const monthCells = useMemo(() => {
    const y = cursor.getFullYear();
    const m = cursor.getMonth();
    const first = new Date(y, m, 1);
    const startOffset = (first.getDay() + 6) % 7;
    const days = new Date(y, m + 1, 0).getDate();
    const cells: { day: number | null; iso?: string }[] = [];
    for (let i = 0; i < startOffset; i++) cells.push({ day: null });
    for (let d = 1; d <= days; d++) {
      cells.push({
        day: d,
        iso: `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
      });
    }
    return cells;
  }, [cursor]);

  const weekDays = useMemo(() => {
    const base = new Date(cursor);
    const day = (base.getDay() + 6) % 7;
    base.setDate(base.getDate() - day);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(base);
      d.setDate(base.getDate() + i);
      return {
        iso: toISO(d),
        label: d.toLocaleDateString('es-AR', { weekday: 'short', day: 'numeric' }),
      };
    });
  }, [cursor]);

  const shiftCursor = (dir: number) => {
    setCursor((prev) => {
      const next = new Date(prev);
      if (view === 'mes') next.setMonth(next.getMonth() + dir);
      else if (view === 'semana') next.setDate(next.getDate() + dir * 7);
      else {
        next.setDate(next.getDate() + dir);
        setSelectedDate(toISO(next));
      }
      return next;
    });
  };

  const dayItems = combinedByDate[selectedDate] || [];

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Agenda unificada"
        title="Calendario"
        subtitle="Incluye tus eventos, entregas de la UNS y publicaciones del corralón. Importá o exportá archivos .ics para Outlook."
        action={
          <>
            <input ref={fileRef} type="file" accept=".ics" onChange={handleImportICS} className="hidden" />
            <button onClick={() => setSyncInfoOpen(true)} className="btn-ghost flex items-center gap-1.5">
              <Info className="w-4 h-4" /> Outlook / Sync
            </button>
            <button onClick={() => fileRef.current?.click()} className="btn-ghost flex items-center gap-1.5">
              <Upload className="w-4 h-4" /> Importar .ics
            </button>
            <button onClick={handleExportICS} className="btn-ghost flex items-center gap-1.5">
              <Download className="w-4 h-4" /> Exportar .ics
            </button>
            <button onClick={() => openNew()} className="btn-primary flex items-center gap-1.5">
              <Plus className="w-4 h-4" /> Evento
            </button>
          </>
        }
      />

      {/* Barra de controles */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button onClick={() => shiftCursor(-1)} className="p-2 rounded-lg border border-borderc bg-surface hover:bg-surface-2">
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            onClick={() => {
              const now = new Date();
              setCursor(now);
              setSelectedDate(toISO(now));
            }}
            className="btn-ghost text-xs"
          >
            Hoy
          </button>
          <button onClick={() => shiftCursor(1)} className="p-2 rounded-lg border border-borderc bg-surface hover:bg-surface-2">
            <ChevronRight className="w-4 h-4" />
          </button>
          <h2 className="font-editorial text-2xl font-semibold capitalize text-ink ml-2">
            {view === 'dia'
              ? formatDateES(selectedDate)
              : cursor.toLocaleDateString('es-AR', { month: 'long', year: 'numeric' })}
          </h2>
        </div>

        <div className="flex gap-1">
          {(['mes', 'semana', 'dia'] as CalView[]).map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize border ${
                view === v
                  ? 'bg-accent text-surface dark:text-[#120f0c] border-accent'
                  : 'bg-surface border-borderc text-muted hover:text-ink'
              }`}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      {/* Vista Mes */}
      {view === 'mes' && (
        <div className="card-paper p-3 sm:p-4 overflow-x-auto">
          <div className="grid grid-cols-7 gap-1 text-center text-[11px] uppercase tracking-wider text-muted mb-2 min-w-[560px]">
            {['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map((d) => (
              <div key={d}>{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1 min-w-[560px]">
            {monthCells.map((cell, idx) => {
              if (!cell.day || !cell.iso) return <div key={idx} className="min-h-[84px]" />;
              const items = combinedByDate[cell.iso] || [];
              const isToday = cell.iso === today;
              const isSelected = cell.iso === selectedDate;
              return (
                <button
                  key={cell.iso}
                  onClick={() => setSelectedDate(cell.iso!)}
                  onDoubleClick={() => openNew(cell.iso)}
                  className={`min-h-[84px] p-1.5 rounded-lg border text-left flex flex-col gap-1 transition-colors ${
                    isSelected
                      ? 'border-sage bg-sage-soft/40'
                      : 'border-borderc/60 bg-paper/40 hover:bg-surface-2/60'
                  }`}
                >
                  <span
                    className={`text-xs w-6 h-6 rounded-full flex items-center justify-center ${
                      isToday ? 'bg-accent text-surface dark:text-[#120f0c] font-semibold' : 'text-ink'
                    }`}
                  >
                    {cell.day}
                  </span>
                  <div className="space-y-0.5 w-full overflow-hidden">
                    {items.slice(0, 3).map((it) => (
                      <div
                        key={it.id}
                        className="text-[10px] px-1.5 py-0.5 rounded truncate text-white"
                        style={{ backgroundColor: it.color }}
                      >
                        {it.time ? `${it.time} ` : ''}
                        {it.title}
                      </div>
                    ))}
                    {items.length > 3 && (
                      <div className="text-[10px] text-muted px-1">+{items.length - 3} más</div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Vista Semana */}
      {view === 'semana' && (
        <div className="grid grid-cols-1 md:grid-cols-7 gap-2">
          {weekDays.map((wd) => {
            const items = combinedByDate[wd.iso] || [];
            return (
              <div
                key={wd.iso}
                className={`card-paper p-3 min-h-[180px] ${
                  wd.iso === today ? 'border-sage' : ''
                }`}
              >
                <div className="flex items-center justify-between border-b border-borderc pb-1.5 mb-2">
                  <span className="text-xs font-medium capitalize text-ink">{wd.label}</span>
                  <button
                    onClick={() => openNew(wd.iso)}
                    className="text-muted hover:text-sage text-xs"
                    title="Agregar"
                  >
                    +
                  </button>
                </div>
                <div className="space-y-1.5">
                  {items.length === 0 ? (
                    <p className="text-[11px] text-muted/70">Libre</p>
                  ) : (
                    items.map((it) => (
                      <div
                        key={it.id}
                        className="p-1.5 rounded text-[11px] text-white"
                        style={{ backgroundColor: it.color }}
                      >
                        {it.time && <div className="opacity-85 font-mono text-[10px]">{it.time}</div>}
                        <div className="leading-tight">{it.title}</div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Detalle del día seleccionado */}
      <section className="card-paper p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-editorial text-2xl font-semibold text-ink">
            Agenda del {formatDateES(selectedDate)}
          </h3>
          <button onClick={() => openNew(selectedDate)} className="btn-ghost text-xs">
            + Agregar en esta fecha
          </button>
        </div>
        {dayItems.length === 0 ? (
          <p className="text-sm text-muted py-4">No hay eventos registrados para este día.</p>
        ) : (
          <div className="space-y-2">
            {dayItems.map((it) => (
              <div
                key={it.id}
                className="flex items-start justify-between gap-3 p-3 rounded-xl border border-borderc bg-paper/60"
              >
                <div className="flex items-start gap-3">
                  <span
                    className="w-2.5 h-2.5 rounded-full mt-1.5 shrink-0"
                    style={{ backgroundColor: it.color }}
                  />
                  <div>
                    <div className="text-sm font-medium text-ink">{it.title}</div>
                    <div className="text-xs text-muted flex flex-wrap gap-2 mt-0.5">
                      {it.time && <span>{it.time} hs</span>}
                      {it.raw?.location && <span>· {it.raw.location}</span>}
                      {it.raw?.reminder && <span>· Recordatorio: {it.raw.reminder}</span>}
                      <Badge>{it.kind}</Badge>
                    </div>
                    {it.raw?.notes && <p className="text-xs text-muted mt-1">{it.raw.notes}</p>}
                  </div>
                </div>
                {it.raw && (
                  <button
                    onClick={() =>
                      setState((prev) => ({
                        ...prev,
                        events: prev.events.filter((ev) => ev.id !== it.id),
                      }))
                    }
                    className="p-1.5 rounded hover:bg-danger-soft text-muted hover:text-danger"
                    title="Eliminar evento"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Modal nuevo evento */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Nuevo evento">
        <form onSubmit={addEvent} className="space-y-3">
          <div>
            <label className="text-xs text-muted block mb-1">Título</label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej: Reunión con proveedor / Entrega TP"
              className="input-paper w-full"
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-xs text-muted block mb-1">Fecha</label>
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="input-paper w-full" />
            </div>
            <div>
              <label className="text-xs text-muted block mb-1">Inicio</label>
              <input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} className="input-paper w-full" />
            </div>
            <div>
              <label className="text-xs text-muted block mb-1">Fin</label>
              <input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} className="input-paper w-full" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-muted block mb-1">Categoría</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as CalendarEvent['category'])}
                className="input-paper w-full"
              >
                {Object.entries(CAT_COLORS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs text-muted block mb-1">Recordatorio</label>
              <input
                value={reminder}
                onChange={(e) => setReminder(e.target.value)}
                placeholder="Ej: 15 min antes"
                className="input-paper w-full"
              />
            </div>
          </div>
          <div>
            <label className="text-xs text-muted block mb-1">Ubicación / enlace</label>
            <input value={location} onChange={(e) => setLocation(e.target.value)} className="input-paper w-full" />
          </div>
          <div>
            <label className="text-xs text-muted block mb-1">Notas</label>
            <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className="input-paper w-full" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-ghost">
              Cancelar
            </button>
            <button type="submit" className="btn-primary">
              Guardar evento
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal info sincronización */}
      <Modal open={syncInfoOpen} onClose={() => setSyncInfoOpen(false)} title="Outlook, Google y Apple Calendar">
        <div className="space-y-3 text-sm text-ink/90">
          <p>
            <strong>Implementado hoy:</strong> Importación y exportación real en formato estándar{' '}
            <code className="font-mono text-xs bg-surface-2 px-1 rounded">.ics</code> con detección automática de duplicados por <code className="font-mono text-xs">UID</code> o título+fecha+hora.
          </p>
          <div className="p-3 rounded-xl bg-paper border border-borderc text-xs space-y-1.5 text-muted">
            <p className="text-ink font-medium">Cómo traer tu calendario de Outlook:</p>
            <p>1. Abrí Outlook Web → Configuración → Calendario → Calendarios compartidos.</p>
            <p>2. En “Publicar un calendario”, descargá el archivo <strong>.ics</strong>.</p>
            <p>3. Hacé clic en <strong>Importar .ics</strong> acá arriba y listo.</p>
          </div>
          <p className="text-xs text-muted">
            <strong>Pendiente (requiere backend/OAuth):</strong> La sincronización automática en vivo con Microsoft Graph (Outlook), Google Calendar API o iCloud CalDAV requiere registrar una app OAuth y un servidor intermedio seguro (para no exponer tokens). Cuando quieras dar ese paso, lo conectamos sobre Supabase Edge Functions.
          </p>
        </div>
      </Modal>
    </div>
  );
};
