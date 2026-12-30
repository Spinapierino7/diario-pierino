import React, { useState } from 'react';
import { Copy, ExternalLink, Plus, Send, Sparkles, Star, Trash2 } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { todayISO, uid } from '../utils/helpers';
import { Badge, SectionHeader } from '../components/ui';

const QUICK_ACTIONS = [
  { label: 'Redactar correo', prompt: 'Redactá un correo claro y cordial para [DESTINATARIO] sobre [TEMA].' },
  { label: 'Consulta profesional', prompt: 'Necesito ayuda con un problema de desarrollo web / marketing para un corralón: [DETALLE].' },
  { label: 'Estudiar (UNS)', prompt: 'Explicame [TEMA] de Ingeniería en Sistemas con intuición, definición formal y ejemplo.' },
  { label: 'Traducir texto', prompt: 'Traducí este texto de forma natural al [IDIOMA]: [TEXTO].' },
  { label: 'Analizar documento', prompt: 'Resumí los puntos clave, fechas y acciones pendientes de este texto: [TEXTO].' },
  { label: 'Organizar jornada', prompt: 'Ordená estas tareas por prioridad e impacto para hoy: [TAREAS].' },
  { label: 'Fórmulas y cálculos', prompt: 'Armá la fórmula y paso a paso para calcular [CÁLCULO].' },
  { label: 'Copy para redes', prompt: 'Escribí 3 copies breves para Instagram de un corralón sobre [PRODUCTO/PROMO].' },
];

export const AIView: React.FC = () => {
  const { state, setState, updateSettings, notify } = useApp();
  const [promptInput, setPromptInput] = useState('');
  const [responseText, setResponseText] = useState('');
  const [loading, setLoading] = useState(false);

  // Nuevo prompt en biblioteca
  const [pTitle, setPTitle] = useState('');
  const [pCat, setPCat] = useState('General');
  const [pContent, setPContent] = useState('');

  const apiKey = state.settings.geminiApiKey?.trim() || '';

  const copyPrompt = (text: string) => {
    navigator.clipboard.writeText(text).catch(() => undefined);
    notify('Prompt copiado al portapapeles.');
  };

  const runGemini = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promptInput.trim()) return;
    if (!apiKey) {
      copyPrompt(promptInput);
      notify('Sin API key: copié tu consulta para pegarla en ChatGPT, Claude o Gemini.');
      return;
    }
    setLoading(true);
    setResponseText('');
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(
          apiKey
        )}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: promptInput }] }],
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error?.message || 'Error consultando Gemini');
      }
      const text =
        data?.candidates?.[0]?.content?.parts?.[0]?.text || 'No se recibió texto de respuesta.';
      setResponseText(text);
    } catch (err) {
      setResponseText(`No se pudo completar la consulta: ${err instanceof Error ? err.message : 'Error'}`);
    } finally {
      setLoading(false);
    }
  };

  const saveQuery = () => {
    if (!promptInput.trim() || !responseText.trim()) return;
    setState((prev) => ({
      ...prev,
      savedAIQueries: [
        {
          id: uid('aiq'),
          prompt: promptInput.trim(),
          response: responseText.trim(),
          date: todayISO(),
          model: 'Gemini',
        },
        ...prev.savedAIQueries,
      ],
    }));
    notify('Consulta archivada.');
  };

  const addPrompt = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pTitle.trim() || !pContent.trim()) return;
    setState((prev) => ({
      ...prev,
      prompts: [
        {
          id: uid('pr'),
          title: pTitle.trim(),
          category: pCat.trim() || 'General',
          content: pContent.trim(),
          favorite: false,
        },
        ...prev.prompts,
      ],
    }));
    setPTitle('');
    setPContent('');
    notify('Prompt guardado en la biblioteca.');
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Productividad asistida"
        title="Asistente de IA"
        subtitle="Accesos rápidos a tus IAs favoritas, biblioteca de prompts reutilizables y chat opcional con tu propia API key de Gemini (no se guarda en el código)."
      />

      {/* Accesos externos */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {[
          { name: 'ChatGPT', desc: 'OpenAI · web', url: 'https://chatgpt.com/' },
          { name: 'Claude', desc: 'Anthropic · web', url: 'https://claude.ai/' },
          { name: 'Gemini', desc: 'Google · web', url: 'https://gemini.google.com/' },
        ].map((ai) => (
          <a
            key={ai.name}
            href={ai.url}
            target="_blank"
            rel="noreferrer"
            className="card-paper p-4 flex items-center justify-between hover:border-sage transition-colors"
          >
            <div>
              <div className="font-editorial text-2xl font-semibold text-ink">{ai.name}</div>
              <div className="text-xs text-muted">{ai.desc}</div>
            </div>
            <ExternalLink className="w-4 h-4 text-muted" />
          </a>
        ))}
      </div>

      {/* Acciones rápidas */}
      <section className="card-paper p-5 space-y-3">
        <h2 className="font-editorial text-2xl font-semibold text-ink">Accesos rápidos</h2>
        <div className="flex flex-wrap gap-2">
          {QUICK_ACTIONS.map((qa) => (
            <button
              key={qa.label}
              onClick={() => setPromptInput(qa.prompt)}
              className="px-3 py-1.5 rounded-lg border border-borderc bg-paper hover:bg-surface-2 text-xs text-ink"
            >
              {qa.label}
            </button>
          ))}
        </div>

        <form onSubmit={runGemini} className="space-y-2.5 pt-2">
          <textarea
            rows={4}
            value={promptInput}
            onChange={(e) => setPromptInput(e.target.value)}
            placeholder="Escribí tu consulta o elegí una plantilla de arriba..."
            className="input-paper w-full"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs text-muted">
              {apiKey
                ? 'Modo integrado activo (Gemini API en tu navegador).'
                : 'Sin API key configurada: se copiará el texto para pegar en ChatGPT/Claude/Gemini.'}
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => copyPrompt(promptInput)} className="btn-ghost text-xs flex items-center gap-1">
                <Copy className="w-3.5 h-3.5" /> Copiar
              </button>
              <button type="submit" disabled={loading} className="btn-sage text-xs flex items-center gap-1">
                <Send className="w-3.5 h-3.5" /> {loading ? 'Pensando...' : apiKey ? 'Consultar' : 'Copiar prompt'}
              </button>
            </div>
          </div>
        </form>

        {responseText && (
          <div className="mt-3 p-4 rounded-xl border border-sage/40 bg-sage-soft/30 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-sage flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" /> Respuesta
              </span>
              <button onClick={saveQuery} className="text-xs text-accent hover:underline">
                Archivar favorita
              </button>
            </div>
            <p className="text-sm text-ink whitespace-pre-wrap leading-relaxed">{responseText}</p>
          </div>
        )}

        {/* API key opcional */}
        <details className="pt-2 text-xs text-muted">
          <summary className="cursor-pointer hover:text-ink">
            Configurar API key gratuita de Gemini (opcional, se guarda solo en tu navegador)
          </summary>
          <div className="mt-2 flex flex-col sm:flex-row gap-2">
            <input
              type="password"
              value={state.settings.geminiApiKey || ''}
              onChange={(e) => updateSettings({ geminiApiKey: e.target.value })}
              placeholder="Pegá tu API key de Google AI Studio"
              className="input-paper flex-1 text-xs"
            />
          </div>
          <p className="mt-1 opacity-80">
            Limitación: al ser una app local sin backend, la clave vive únicamente en el <code>localStorage</code> de este dispositivo. Nunca se incluye en el código fuente ni se comparte con terceros.
          </p>
        </details>
      </section>

      {/* Biblioteca de prompts */}
      <section className="space-y-3">
        <h2 className="font-editorial text-2xl font-semibold text-ink">Biblioteca de prompts</h2>
        <form onSubmit={addPrompt} className="card-paper p-4 space-y-2">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input value={pTitle} onChange={(e) => setPTitle(e.target.value)} placeholder="Título del prompt" className="input-paper sm:col-span-2" />
            <input value={pCat} onChange={(e) => setPCat(e.target.value)} placeholder="Categoría" className="input-paper" />
          </div>
          <textarea rows={2} value={pContent} onChange={(e) => setPContent(e.target.value)} placeholder="Texto del prompt..." className="input-paper w-full" />
          <div className="flex justify-end">
            <button type="submit" className="btn-primary text-xs flex items-center gap-1">
              <Plus className="w-3.5 h-3.5" /> Guardar prompt
            </button>
          </div>
        </form>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {state.prompts.map((p) => (
            <div key={p.id} className="card-paper p-4 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-medium text-sm text-ink">{p.title}</h3>
                  <Badge>{p.category}</Badge>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() =>
                      setState((prev) => ({
                        ...prev,
                        prompts: prev.prompts.map((x) =>
                          x.id === p.id ? { ...x, favorite: !x.favorite } : x
                        ),
                      }))
                    }
                    className={p.favorite ? 'text-gold' : 'text-muted'}
                  >
                    <Star className="w-4 h-4" fill={p.favorite ? 'currentColor' : 'none'} />
                  </button>
                  <button
                    onClick={() =>
                      setState((prev) => ({
                        ...prev,
                        prompts: prev.prompts.filter((x) => x.id !== p.id),
                      }))
                    }
                    className="text-muted hover:text-danger"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <p className="text-xs text-muted whitespace-pre-wrap">{p.content}</p>
              <div className="flex gap-2 pt-1">
                <button onClick={() => setPromptInput(p.content)} className="text-xs text-sage hover:underline">
                  Usar arriba
                </button>
                <button onClick={() => copyPrompt(p.content)} className="text-xs text-accent hover:underline">
                  Copiar
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Archivador */}
      {state.savedAIQueries.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-editorial text-2xl font-semibold text-ink">Consultas archivadas</h2>
          <div className="space-y-2">
            {state.savedAIQueries.map((q) => (
              <div key={q.id} className="card-paper p-4 space-y-1.5">
                <div className="flex justify-between items-start gap-2">
                  <p className="text-xs font-medium text-accent">{q.prompt}</p>
                  <button
                    onClick={() =>
                      setState((prev) => ({
                        ...prev,
                        savedAIQueries: prev.savedAIQueries.filter((x) => x.id !== q.id),
                      }))
                    }
                    className="text-muted hover:text-danger"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <p className="text-xs text-ink/85 whitespace-pre-wrap">{q.response}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
