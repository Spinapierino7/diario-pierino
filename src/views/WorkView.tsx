import React, { useState } from 'react';
import {
  Calculator,
  Check,
  Download,
  FileText,
  FolderKanban,
  Mail,
  Plus,
  Share2,
  Trash2,
  Users,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import { ContentPost, WorkDoc, WorkEmailLog, WorkProject } from '../types';
import { downloadFile, formatCurrency, formatDateES, todayISO, uid } from '../utils/helpers';
import { Badge, EmptyState, ProgressBar, SectionHeader } from '../components/ui';

type WorkTab = 'publicaciones' | 'proyectos' | 'contactos' | 'correos' | 'docs' | 'calculadoras' | 'checklists';

const POST_STATUS: Record<ContentPost['status'], { label: string; color: string }> = {
  idea: { label: 'Idea', color: '#7a7267' },
  diseno: { label: 'Diseño', color: '#a68545' },
  copy: { label: 'Copy', color: '#6f9fb8' },
  programada: { label: 'Programada', color: '#5e735a' },
  publicada: { label: 'Publicada', color: '#3f573d' },
};

export const WorkView: React.FC = () => {
  const { state, setState, notify } = useApp();
  const [tab, setTab] = useState<WorkTab>('publicaciones');

  // Publicación form
  const [postTitle, setPostTitle] = useState('');
  const [postChannel, setPostChannel] = useState<ContentPost['channel']>('Instagram');
  const [postDate, setPostDate] = useState(todayISO());
  const [postStatus, setPostStatus] = useState<ContentPost['status']>('idea');
  const [postCopy, setPostCopy] = useState('');

  // Proyecto form
  const [projName, setProjName] = useState('');
  const [projClient, setProjClient] = useState('Corralón');
  const [projDue, setProjDue] = useState('');

  // Contacto form
  const [cName, setCName] = useState('');
  const [cRole, setCRole] = useState('');
  const [cPhone, setCPhone] = useState('');
  const [cEmail, setCEmail] = useState('');

  // Email log form
  const [emSubj, setEmSubj] = useState('');
  const [emFrom, setEmFrom] = useState('');

  // Docs form
  const [docTitle, setDocTitle] = useState('');
  const [docType, setDocType] = useState<WorkDoc['type']>('presupuesto');
  const [docDue, setDocDue] = useState('');
  const [docUrl, setDocUrl] = useState('');

  // Checklist form
  const [chkGroup, setChkGroup] = useState('Pre-publicación');
  const [chkText, setChkText] = useState('');

  // Calculadoras especializadas
  const [hours, setHours] = useState(20);
  const [rateARS, setRateARS] = useState(12000);
  const [extraCost, setExtraCost] = useState(0);
  const [ivaPct, setIvaPct] = useState(21);

  const [matCost, setMatCost] = useState(10000);
  const [marginPct, setMarginPct] = useState(30);
  const [cuotas, setCuotas] = useState(3);

  const [engLikes, setEngLikes] = useState(120);
  const [engComments, setEngComments] = useState(14);
  const [engShares, setEngShares] = useState(8);
  const [engReach, setEngReach] = useState(1800);

  const exportReport = () => {
    const lines = [
      `# Reporte Profesional — ${state.settings.userName}`,
      `Fecha: ${formatDateES(todayISO())}`,
      '',
      `## Publicaciones (${state.contentPosts.length})`,
      ...state.contentPosts.map((p) => `- [${p.status}] ${p.date} · ${p.channel} · ${p.title}`),
      '',
      `## Proyectos (${state.workProjects.length})`,
      ...state.workProjects.map((p) => `- ${p.name} (${p.client}) · ${p.progress}% · ${p.status}`),
      '',
      `## Documentos y vencimientos (${state.workDocs.length})`,
      ...state.workDocs.map((d) => `- [${d.type}] ${d.title}${d.dueDate ? ` · Vence ${d.dueDate}` : ''}`),
    ];
    downloadFile(`reporte-corralon-${todayISO()}.md`, lines.join('\n'), 'text/markdown;charset=utf-8');
    notify('Reporte Markdown exportado.');
  };

  const webSubtotal = hours * rateARS + extraCost;
  const webTotal = webSubtotal * (1 + ivaPct / 100);
  const matPrice = matCost * (1 + marginPct / 100);
  const engRate = engReach > 0 ? ((engLikes + engComments + engShares) / engReach) * 100 : 0;

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Espacio profesional · Corralón & Desarrollo Web"
        title="Trabajo y publicaciones"
        subtitle="Calendario editorial de redes, proyectos del sitio web, contactos, documentos, checklists y calculadoras en ARS."
        action={
          <button onClick={exportReport} className="btn-ghost flex items-center gap-1.5">
            <Download className="w-4 h-4" /> Exportar reporte
          </button>
        }
      />

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-borderc pb-3">
        {(
          [
            ['publicaciones', 'Publicaciones', <Share2 className="w-3.5 h-3.5" />],
            ['proyectos', 'Proyectos Web', <FolderKanban className="w-3.5 h-3.5" />],
            ['contactos', 'Contactos', <Users className="w-3.5 h-3.5" />],
            ['correos', 'Seguimiento correos', <Mail className="w-3.5 h-3.5" />],
            ['docs', 'Documentos', <FileText className="w-3.5 h-3.5" />],
            ['calculadoras', 'Calculadoras', <Calculator className="w-3.5 h-3.5" />],
            ['checklists', 'Checklists', <Check className="w-3.5 h-3.5" />],
          ] as [WorkTab, string, React.ReactNode][]
        ).map(([id, label, icon]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 border transition-colors ${
              tab === id
                ? 'bg-accent text-surface dark:text-[#120f0c] border-accent'
                : 'bg-surface border-borderc text-muted hover:text-ink'
            }`}
          >
            {icon} {label}
          </button>
        ))}
      </div>

      {/* PUBLICACIONES (Calendario editorial) */}
      {tab === 'publicaciones' && (
        <div className="space-y-5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!postTitle.trim()) return;
              setState((prev) => ({
                ...prev,
                contentPosts: [
                  {
                    id: uid('post'),
                    title: postTitle.trim(),
                    channel: postChannel,
                    date: postDate,
                    status: postStatus,
                    copy: postCopy || undefined,
                  },
                  ...prev.contentPosts,
                ],
              }));
              setPostTitle('');
              setPostCopy('');
              notify('Publicación agregada (también aparece en Calendario).');
            }}
            className="card-paper p-4 grid grid-cols-1 md:grid-cols-6 gap-2.5"
          >
            <input
              value={postTitle}
              onChange={(e) => setPostTitle(e.target.value)}
              placeholder="Título o tema de la publicación"
              className="input-paper md:col-span-2"
            />
            <select
              value={postChannel}
              onChange={(e) => setPostChannel(e.target.value as ContentPost['channel'])}
              className="input-paper"
            >
              <option>Instagram</option>
              <option>Facebook</option>
              <option>Web</option>
              <option>WhatsApp</option>
              <option>TikTok</option>
            </select>
            <input type="date" value={postDate} onChange={(e) => setPostDate(e.target.value)} className="input-paper" />
            <select
              value={postStatus}
              onChange={(e) => setPostStatus(e.target.value as ContentPost['status'])}
              className="input-paper"
            >
              {Object.entries(POST_STATUS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.label}
                </option>
              ))}
            </select>
            <button type="submit" className="btn-sage flex items-center justify-center gap-1">
              <Plus className="w-4 h-4" /> Sumar
            </button>
            <input
              value={postCopy}
              onChange={(e) => setPostCopy(e.target.value)}
              placeholder="Copy / notas del post (opcional)"
              className="input-paper md:col-span-6"
            />
          </form>

          {state.contentPosts.length === 0 ? (
            <EmptyState
              icon={<Share2 className="w-7 h-7" />}
              title="Calendario de publicaciones vacío"
              description="Cargá las publicaciones del corralón con fecha, red y estado. También se reflejan automáticamente en tu Calendario."
            />
          ) : (
            <div className="space-y-2.5">
              {[...state.contentPosts]
                .sort((a, b) => a.date.localeCompare(b.date))
                .map((p) => (
                  <div key={p.id} className="card-paper p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium text-sm text-ink">{p.title}</span>
                        <Badge color={POST_STATUS[p.status].color}>{POST_STATUS[p.status].label}</Badge>
                        <Badge>{p.channel}</Badge>
                      </div>
                      <p className="text-xs text-muted mt-1">{formatDateES(p.date)}</p>
                      {p.copy && <p className="text-xs text-ink/80 mt-1 whitespace-pre-wrap">{p.copy}</p>}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <select
                        value={p.status}
                        onChange={(e) =>
                          setState((prev) => ({
                            ...prev,
                            contentPosts: prev.contentPosts.map((x) =>
                              x.id === p.id ? { ...x, status: e.target.value as ContentPost['status'] } : x
                            ),
                          }))
                        }
                        className="input-paper text-xs py-1"
                      >
                        {Object.entries(POST_STATUS).map(([k, v]) => (
                          <option key={k} value={k}>
                            {v.label}
                          </option>
                        ))}
                      </select>
                      <button
                        onClick={() =>
                          setState((prev) => ({
                            ...prev,
                            contentPosts: prev.contentPosts.filter((x) => x.id !== p.id),
                          }))
                        }
                        className="p-1.5 text-muted hover:text-danger"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </div>
      )}

      {/* PROYECTOS */}
      {tab === 'proyectos' && (
        <div className="space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!projName.trim()) return;
              const item: WorkProject = {
                id: uid('proj'),
                name: projName.trim(),
                client: projClient.trim() || 'Corralón',
                status: 'en_progreso',
                progress: 0,
                dueDate: projDue || undefined,
              };
              setState((prev) => ({ ...prev, workProjects: [item, ...prev.workProjects] }));
              setProjName('');
              setProjDue('');
            }}
            className="card-paper p-4 grid grid-cols-1 sm:grid-cols-4 gap-2"
          >
            <input value={projName} onChange={(e) => setProjName(e.target.value)} placeholder="Nombre del proyecto" className="input-paper sm:col-span-2" />
            <input value={projClient} onChange={(e) => setProjClient(e.target.value)} placeholder="Cliente / área" className="input-paper" />
            <div className="flex gap-2">
              <input type="date" value={projDue} onChange={(e) => setProjDue(e.target.value)} className="input-paper flex-1" />
              <button type="submit" className="btn-primary">Crear</button>
            </div>
          </form>

          {state.workProjects.length === 0 ? (
            <EmptyState
              icon={<FolderKanban className="w-7 h-7" />}
              title="Sin proyectos cargados"
              description="Registrá el desarrollo de la web del corralón, catálogo, mejoras o proyectos freelance."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {state.workProjects.map((p) => (
                <div key={p.id} className="card-paper p-4 space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-medium text-ink">{p.name}</h3>
                      <p className="text-xs text-muted">
                        {p.client} {p.dueDate ? `· Entrega ${formatDateES(p.dueDate)}` : ''}
                      </p>
                    </div>
                    <button
                      onClick={() =>
                        setState((prev) => ({
                          ...prev,
                          workProjects: prev.workProjects.filter((x) => x.id !== p.id),
                        }))
                      }
                      className="text-muted hover:text-danger"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div>
                    <div className="flex justify-between text-xs text-muted mb-1">
                      <span>Avance</span>
                      <span className="font-mono">{p.progress}%</span>
                    </div>
                    <ProgressBar value={p.progress} />
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={p.progress}
                      onChange={(e) =>
                        setState((prev) => ({
                          ...prev,
                          workProjects: prev.workProjects.map((x) =>
                            x.id === p.id ? { ...x, progress: Number(e.target.value) } : x
                          ),
                        }))
                      }
                      className="w-full mt-2 accent-[#5e735a]"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* CONTACTOS */}
      {tab === 'contactos' && (
        <div className="space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!cName.trim()) return;
              setState((prev) => ({
                ...prev,
                workContacts: [
                  { id: uid('ct'), name: cName.trim(), role: cRole || 'Contacto', phone: cPhone, email: cEmail },
                  ...prev.workContacts,
                ],
              }));
              setCName('');
              setCRole('');
              setCPhone('');
              setCEmail('');
            }}
            className="card-paper p-4 grid grid-cols-1 sm:grid-cols-5 gap-2"
          >
            <input value={cName} onChange={(e) => setCName(e.target.value)} placeholder="Nombre" className="input-paper" />
            <input value={cRole} onChange={(e) => setCRole(e.target.value)} placeholder="Rol / proveedor" className="input-paper" />
            <input value={cPhone} onChange={(e) => setCPhone(e.target.value)} placeholder="Teléfono / WA" className="input-paper" />
            <input value={cEmail} onChange={(e) => setCEmail(e.target.value)} placeholder="Email" className="input-paper" />
            <button type="submit" className="btn-sage">Agregar</button>
          </form>
          {state.workContacts.length === 0 ? (
            <EmptyState title="Directorio vacío" description="Guardá proveedores, clientes o contactos del corralón." />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {state.workContacts.map((c) => (
                <div key={c.id} className="card-paper p-3.5 flex items-center justify-between">
                  <div>
                    <div className="font-medium text-sm text-ink">{c.name}</div>
                    <div className="text-xs text-muted">{c.role}</div>
                    <div className="text-xs text-muted mt-0.5">
                      {c.phone} {c.email ? `· ${c.email}` : ''}
                    </div>
                  </div>
                  <button
                    onClick={() =>
                      setState((prev) => ({
                        ...prev,
                        workContacts: prev.workContacts.filter((x) => x.id !== c.id),
                      }))
                    }
                    className="text-muted hover:text-danger"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SEGUIMIENTO CORREOS */}
      {tab === 'correos' && (
        <div className="space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!emSubj.trim()) return;
              const entry: WorkEmailLog = {
                id: uid('em'),
                subject: emSubj.trim(),
                from: emFrom.trim() || 'Desconocido',
                date: todayISO(),
                status: 'pendiente',
              };
              setState((prev) => ({ ...prev, workEmails: [entry, ...prev.workEmails] }));
              setEmSubj('');
              setEmFrom('');
            }}
            className="card-paper p-4 grid grid-cols-1 sm:grid-cols-4 gap-2"
          >
            <input value={emSubj} onChange={(e) => setEmSubj(e.target.value)} placeholder="Asunto del correo" className="input-paper sm:col-span-2" />
            <input value={emFrom} onChange={(e) => setEmFrom(e.target.value)} placeholder="Remitente" className="input-paper" />
            <button type="submit" className="btn-primary">Registrar</button>
          </form>
          {state.workEmails.length === 0 ? (
            <EmptyState title="Sin correos en seguimiento" description="Anotá mensajes importantes que requieren respuesta o seguimiento." />
          ) : (
            <div className="space-y-2">
              {state.workEmails.map((em) => (
                <div key={em.id} className="card-paper p-3.5 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-medium text-ink">{em.subject}</div>
                    <div className="text-xs text-muted">{em.from} · {formatDateES(em.date)}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={em.status}
                      onChange={(e) =>
                        setState((prev) => ({
                          ...prev,
                          workEmails: prev.workEmails.map((x) =>
                            x.id === em.id ? { ...x, status: e.target.value as WorkEmailLog['status'] } : x
                          ),
                        }))
                      }
                      className="input-paper text-xs py-1"
                    >
                      <option value="pendiente">Pendiente</option>
                      <option value="seguimiento">Seguimiento</option>
                      <option value="respondido">Respondido</option>
                    </select>
                    <button
                      onClick={() =>
                        setState((prev) => ({
                          ...prev,
                          workEmails: prev.workEmails.filter((x) => x.id !== em.id),
                        }))
                      }
                      className="text-muted hover:text-danger"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* DOCUMENTOS */}
      {tab === 'docs' && (
        <div className="space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!docTitle.trim()) return;
              setState((prev) => ({
                ...prev,
                workDocs: [
                  {
                    id: uid('doc'),
                    title: docTitle.trim(),
                    type: docType,
                    date: todayISO(),
                    dueDate: docDue || undefined,
                    url: docUrl || undefined,
                  },
                  ...prev.workDocs,
                ],
              }));
              setDocTitle('');
              setDocDue('');
              setDocUrl('');
            }}
            className="card-paper p-4 grid grid-cols-1 sm:grid-cols-5 gap-2"
          >
            <input value={docTitle} onChange={(e) => setDocTitle(e.target.value)} placeholder="Documento / factura / brief" className="input-paper sm:col-span-2" />
            <select value={docType} onChange={(e) => setDocType(e.target.value as WorkDoc['type'])} className="input-paper">
              <option value="presupuesto">Presupuesto</option>
              <option value="factura">Factura</option>
              <option value="brief">Brief</option>
              <option value="recurso">Recurso</option>
              <option value="otro">Otro</option>
            </select>
            <input type="date" value={docDue} onChange={(e) => setDocDue(e.target.value)} className="input-paper" title="Vencimiento opcional" />
            <button type="submit" className="btn-sage">Guardar</button>
            <input value={docUrl} onChange={(e) => setDocUrl(e.target.value)} placeholder="Enlace a Drive/Figma/archivo (opcional)" className="input-paper sm:col-span-5" />
          </form>
          {state.workDocs.length === 0 ? (
            <EmptyState title="Sin documentos registrados" description="Centralizá presupuestos, facturas, briefs y vencimientos." />
          ) : (
            <div className="space-y-2">
              {state.workDocs.map((d) => (
                <div key={d.id} className="card-paper p-3.5 flex items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-ink">{d.title}</span>
                      <Badge>{d.type}</Badge>
                    </div>
                    <div className="text-xs text-muted mt-0.5">
                      Cargado {formatDateES(d.date)} {d.dueDate ? `· Vence ${formatDateES(d.dueDate)}` : ''}
                      {d.url && (
                        <>
                          {' · '}
                          <a href={d.url} target="_blank" rel="noreferrer" className="text-sage hover:underline">
                            Abrir enlace
                          </a>
                        </>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={() =>
                      setState((prev) => ({
                        ...prev,
                        workDocs: prev.workDocs.filter((x) => x.id !== d.id),
                      }))
                    }
                    className="text-muted hover:text-danger"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* CALCULADORAS ESPECIALIZADAS */}
      {tab === 'calculadoras' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="card-paper p-5 space-y-3">
            <h3 className="font-editorial text-2xl font-semibold text-ink">Presupuesto Web</h3>
            <label className="block text-xs text-muted">
              Horas estimadas
              <input type="number" value={hours} onChange={(e) => setHours(Number(e.target.value))} className="input-paper w-full mt-1" />
            </label>
            <label className="block text-xs text-muted">
              Valor hora (ARS)
              <input type="number" value={rateARS} onChange={(e) => setRateARS(Number(e.target.value))} className="input-paper w-full mt-1" />
            </label>
            <label className="block text-xs text-muted">
              Hosting / extras (ARS)
              <input type="number" value={extraCost} onChange={(e) => setExtraCost(Number(e.target.value))} className="input-paper w-full mt-1" />
            </label>
            <label className="block text-xs text-muted">
              IVA / impuesto (%)
              <input type="number" value={ivaPct} onChange={(e) => setIvaPct(Number(e.target.value))} className="input-paper w-full mt-1" />
            </label>
            <div className="pt-3 border-t border-borderc flex justify-between items-baseline">
              <span className="text-xs text-muted">Total final</span>
              <span className="font-mono text-xl font-semibold text-sage">{formatCurrency(webTotal, 'ARS')}</span>
            </div>
          </div>

          <div className="card-paper p-5 space-y-3">
            <h3 className="font-editorial text-2xl font-semibold text-ink">Precio y cuotas (Corralón)</h3>
            <label className="block text-xs text-muted">
              Costo base (ARS)
              <input type="number" value={matCost} onChange={(e) => setMatCost(Number(e.target.value))} className="input-paper w-full mt-1" />
            </label>
            <label className="block text-xs text-muted">
              Margen (%)
              <input type="number" value={marginPct} onChange={(e) => setMarginPct(Number(e.target.value))} className="input-paper w-full mt-1" />
            </label>
            <label className="block text-xs text-muted">
              Cantidad de cuotas
              <input type="number" min={1} value={cuotas} onChange={(e) => setCuotas(Math.max(1, Number(e.target.value)))} className="input-paper w-full mt-1" />
            </label>
            <div className="pt-3 border-t border-borderc space-y-1 text-sm">
              <div className="flex justify-between">
                <span className="text-xs text-muted">Precio venta</span>
                <span className="font-mono font-semibold text-ink">{formatCurrency(matPrice, 'ARS')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-xs text-muted">Por cuota ({cuotas})</span>
                <span className="font-mono text-sage">{formatCurrency(matPrice / cuotas, 'ARS')}</span>
              </div>
            </div>
          </div>

          <div className="card-paper p-5 space-y-3">
            <h3 className="font-editorial text-2xl font-semibold text-ink">Engagement redes</h3>
            <label className="block text-xs text-muted">
              Me gusta
              <input type="number" value={engLikes} onChange={(e) => setEngLikes(Number(e.target.value))} className="input-paper w-full mt-1" />
            </label>
            <label className="block text-xs text-muted">
              Comentarios
              <input type="number" value={engComments} onChange={(e) => setEngComments(Number(e.target.value))} className="input-paper w-full mt-1" />
            </label>
            <label className="block text-xs text-muted">
              Compartidos / guardados
              <input type="number" value={engShares} onChange={(e) => setEngShares(Number(e.target.value))} className="input-paper w-full mt-1" />
            </label>
            <label className="block text-xs text-muted">
              Alcance
              <input type="number" value={engReach} onChange={(e) => setEngReach(Number(e.target.value))} className="input-paper w-full mt-1" />
            </label>
            <div className="pt-3 border-t border-borderc flex justify-between items-baseline">
              <span className="text-xs text-muted">Tasa</span>
              <span className="font-mono text-xl font-semibold text-sage">{engRate.toFixed(2)}%</span>
            </div>
          </div>
        </div>
      )}

      {/* CHECKLISTS */}
      {tab === 'checklists' && (
        <div className="space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!chkText.trim()) return;
              setState((prev) => ({
                ...prev,
                workChecklists: [
                  ...prev.workChecklists,
                  { id: uid('chk'), group: chkGroup.trim() || 'General', text: chkText.trim(), done: false },
                ],
              }));
              setChkText('');
            }}
            className="card-paper p-4 flex flex-col sm:flex-row gap-2"
          >
            <input value={chkGroup} onChange={(e) => setChkGroup(e.target.value)} placeholder="Grupo (ej: Pre-publicación)" className="input-paper sm:w-52" />
            <input value={chkText} onChange={(e) => setChkText(e.target.value)} placeholder="Nuevo ítem de checklist..." className="input-paper flex-1" />
            <button type="submit" className="btn-primary">Agregar</button>
          </form>

          {Array.from(new Set(state.workChecklists.map((c) => c.group))).map((group) => (
            <div key={group} className="card-paper p-4 space-y-2">
              <h3 className="font-editorial text-xl font-semibold text-ink">{group}</h3>
              {state.workChecklists
                .filter((c) => c.group === group)
                .map((item) => (
                  <div key={item.id} className="flex items-center justify-between gap-2 py-1">
                    <button
                      onClick={() =>
                        setState((prev) => ({
                          ...prev,
                          workChecklists: prev.workChecklists.map((x) =>
                            x.id === item.id ? { ...x, done: !x.done } : x
                          ),
                        }))
                      }
                      className="flex items-center gap-2.5 text-left text-sm"
                    >
                      <span
                        className={`w-4 h-4 rounded border flex items-center justify-center ${
                          item.done ? 'bg-sage border-sage text-white' : 'border-borderc'
                        }`}
                      >
                        {item.done && <Check className="w-3 h-3" />}
                      </span>
                      <span className={item.done ? 'line-through text-muted' : 'text-ink'}>
                        {item.text}
                      </span>
                    </button>
                    <button
                      onClick={() =>
                        setState((prev) => ({
                          ...prev,
                          workChecklists: prev.workChecklists.filter((x) => x.id !== item.id),
                        }))
                      }
                      className="text-muted hover:text-danger text-xs"
                    >
                      ×
                    </button>
                  </div>
                ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
