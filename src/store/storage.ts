import { AppState, SectionId } from '../types';

export const STORAGE_KEY = 'diario_pierino_state_v1';

export const ALL_VISIBLE: Record<SectionId, boolean> = {
  home: true,
  tasks: true,
  calendar: true,
  work: true,
  academic: true,
  roadmaps: true,
  habits: true,
  finance: true,
  goals: true,
  personal: true,
  ai: true,
  mail: true,
  settings: true,
};

export function createInitialState(): AppState {
  return {
    version: 1,
    lastSaved: new Date().toISOString(),
    settings: {
      userName: 'Pierino Spina',
      projectTitle: 'Diario',
      theme: 'clasico',
      darkMode: false,
      paperStyle: 'textured',
      patternOpacity: 0.2,
      patternSize: 24,
      fontPreset: 'editorial',
      bgScene: 'chalten',
      bgSceneOpacity: 0.16,
      showArgDetails: true,
      showSubtleFandom: true,
      currency: 'ARS',
      monthlyBudget: 0,
      language: 'es-AR',
      timezone: 'America/Argentina/Buenos_Aires',
      visibleModules: { ...ALL_VISIBLE },
      pinEnabled: false,
      geminiApiKey: '',
      supabaseUrl: '',
      supabaseAnonKey: '',
      cloudAutoSync: true,
    },
    taskCategories: [
      { id: 'cat_uni', name: 'Universidad (UNS)', color: '#5e735a' },
      { id: 'cat_corralon', name: 'Corralón / Web', color: '#6f4e37' },
      { id: 'cat_cursos', name: 'Cursos / Roadmaps', color: '#6f9fb8' },
      { id: 'cat_personal', name: 'Personal', color: '#a68545' },
    ],
    // Sin datos ficticios haciéndose pasar por información real
    tasks: [],
    events: [],
    postIts: [],
    countdowns: [],
    shortcuts: [],
    notifications: [],
    contentPosts: [],
    workProjects: [],
    workContacts: [],
    workEmails: [],
    workDocs: [],
    workChecklists: [
      { id: 'chk_1', group: 'Pre-publicación', text: 'Revisar ortografía y tono del copy', done: false },
      { id: 'chk_2', group: 'Pre-publicación', text: 'Verificar formato y nitidez de imagen', done: false },
      { id: 'chk_3', group: 'Pre-publicación', text: 'Confirmar precio/stock si corresponde', done: false },
      { id: 'chk_4', group: 'Pre-publicación', text: 'Incluir llamado a la acción (WhatsApp / Web)', done: false },
      { id: 'chk_5', group: 'Deploy web', text: 'Probar vista mobile y desktop', done: false },
      { id: 'chk_6', group: 'Deploy web', text: 'Revisar enlaces, formularios y contacto', done: false },
      { id: 'chk_7', group: 'Deploy web', text: 'Ejecutar build sin errores ni warnings críticos', done: false },
    ],
    subjects: [],
    exams: [],
    grades: [],
    studyNotes: [],
    roadmapCategories: [
      {
        id: 'rm_ciber',
        name: 'Ciberseguridad',
        color: '#9c4a42',
        description: 'Fundamentos, redes, seguridad ofensiva y defensiva.',
      },
      {
        id: 'rm_ia',
        name: 'IA',
        color: '#5e735a',
        description: 'Machine Learning, LLMs, prompting e ingeniería aplicada.',
      },
      {
        id: 'rm_idiomas',
        name: 'Idiomas',
        color: '#a68545',
        description: 'Comprensión, lectura técnica y práctica oral.',
      },
      {
        id: 'rm_data',
        name: 'Data',
        color: '#6f9fb8',
        description: 'SQL, análisis, visualización e ingeniería de datos.',
      },
    ],
    courses: [],
    habits: [],
    transactions: [],
    debts: [],
    savingGoals: [],
    goals: [],
    personalEntries: [],
    prompts: [
      {
        id: 'pr_1',
        title: 'Redactar correo formal',
        category: 'Trabajo',
        content: 'Redactá un correo cordial, claro y conciso dirigido a [DESTINATARIO] sobre [TEMA]. Tono profesional y argentino neutro.',
        favorite: true,
      },
      {
        id: 'pr_2',
        title: 'Copy para redes del corralón',
        category: 'Corralón',
        content: 'Escribí 3 opciones de copy para Instagram sobre [PRODUCTO/PROMO] para un corralón de materiales. Cerrá con llamado a la acción a WhatsApp/web.',
        favorite: true,
      },
      {
        id: 'pr_3',
        title: 'Explicar tema de la facultad',
        category: 'Estudio',
        content: 'Explicame [TEMA] como estudiante de 5to año de Ingeniería en Sistemas: primero intuición, después definición formal y por último un ejemplo aplicado.',
        favorite: false,
      },
      {
        id: 'pr_4',
        title: 'Organizar mi jornada',
        category: 'Productividad',
        content: 'Tengo estas tareas hoy: [LISTA]. Ordenalas por prioridad usando foco profundo y bloques de tiempo realistas, dejando margen para descanso.',
        favorite: false,
      },
    ],
    savedAIQueries: [],
  };
}

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const base = createInitialState();
    return {
      ...base,
      ...parsed,
      settings: {
        ...base.settings,
        ...(parsed.settings || {}),
        visibleModules: {
          ...ALL_VISIBLE,
          ...(parsed.settings?.visibleModules || {}),
        },
      },
      taskCategories: parsed.taskCategories?.length ? parsed.taskCategories : base.taskCategories,
      roadmapCategories: parsed.roadmapCategories?.length ? parsed.roadmapCategories : base.roadmapCategories,
      workChecklists: parsed.workChecklists ?? base.workChecklists,
      prompts: parsed.prompts ?? base.prompts,
    };
  } catch {
    return createInitialState();
  }
}

export function saveState(state: AppState): void {
  try {
    const payload = {
      ...state,
      lastSaved: new Date().toISOString(),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch (err) {
    console.error('Error guardando estado local:', err);
  }
}
