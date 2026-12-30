export type SectionId =
  | 'home'
  | 'tasks'
  | 'calendar'
  | 'work'
  | 'academic'
  | 'roadmaps'
  | 'habits'
  | 'finance'
  | 'goals'
  | 'personal'
  | 'ai'
  | 'mail'
  | 'settings';

export type Priority = 'alta' | 'media' | 'baja';
export type Recurrence = 'ninguna' | 'diaria' | 'semanal' | 'mensual';

export interface TaskCategory {
  id: string;
  name: string;
  color: string;
}

export interface Task {
  id: string;
  title: string;
  notes?: string;
  date: string; // YYYY-MM-DD
  time?: string; // HH:mm
  priority: Priority;
  categoryId: string;
  recurrence: Recurrence;
  completed: boolean;
  completedAt?: string;
  createdAt: string;
}

export interface CalendarEvent {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  startTime?: string; // HH:mm
  endTime?: string; // HH:mm
  category: 'personal' | 'uni' | 'corralon' | 'publicacion' | 'examen' | 'otro';
  color: string;
  reminder?: string;
  notes?: string;
  location?: string;
  uid?: string; // para evitar duplicados al importar ICS
  source?: 'manual' | 'ics';
}

export interface PostItNote {
  id: string;
  text: string;
  color: 'crema' | 'salvia' | 'terracota' | 'celeste';
  createdAt: string;
}

export interface Countdown {
  id: string;
  title: string;
  targetDate: string; // YYYY-MM-DD
  tag?: string;
}

export interface Shortcut {
  id: string;
  label: string;
  url: string;
  group?: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  detail?: string;
  date: string;
  read: boolean;
}

/* Espacio Profesional (Corralón + Desarrollo Web + Redes) */
export interface ContentPost {
  id: string;
  title: string;
  channel: 'Instagram' | 'Facebook' | 'Web' | 'WhatsApp' | 'TikTok';
  date: string;
  status: 'idea' | 'diseno' | 'copy' | 'programada' | 'publicada';
  copy?: string;
  assetNote?: string;
}

export interface WorkProject {
  id: string;
  name: string;
  client: string;
  status: 'en_progreso' | 'revision' | 'pausado' | 'completado';
  progress: number;
  dueDate?: string;
  notes?: string;
}

export interface WorkContact {
  id: string;
  name: string;
  role: string;
  phone?: string;
  email?: string;
  notes?: string;
}

export interface WorkEmailLog {
  id: string;
  subject: string;
  from: string;
  date: string;
  status: 'pendiente' | 'respondido' | 'seguimiento';
  notes?: string;
}

export interface WorkDoc {
  id: string;
  title: string;
  type: 'presupuesto' | 'factura' | 'brief' | 'recurso' | 'otro';
  url?: string;
  date: string;
  dueDate?: string;
  notes?: string;
}

export interface ChecklistItem {
  id: string;
  group: string;
  text: string;
  done: boolean;
}

/* Espacio Académico (UNS) */
export interface Subject {
  id: string;
  name: string;
  professor?: string;
  schedule?: string;
  year?: string;
  url?: string;
  status: 'cursando' | 'regular' | 'aprobada' | 'pendiente';
  notes?: string;
}

export interface AcademicExam {
  id: string;
  subjectId: string;
  title: string;
  type: 'parcial' | 'final' | 'tp' | 'entrega';
  date: string;
  done: boolean;
}

export interface Grade {
  id: string;
  subjectId: string;
  instance: string;
  score: number;
  date: string;
}

export interface StudyNote {
  id: string;
  subjectId: string;
  title: string;
  content: string;
  updatedAt: string;
}

/* Roadmaps y Cursos */
export interface RoadmapCategory {
  id: string;
  name: string;
  color: string;
  description?: string;
}

export interface CourseTopic {
  id: string;
  title: string;
  done: boolean;
}

export interface Course {
  id: string;
  categoryId: string;
  title: string;
  platform?: string;
  url?: string;
  hours?: number;
  notes?: string;
  topics: CourseTopic[];
  order: number;
}

/* Habit Tracker */
export interface Habit {
  id: string;
  name: string;
  color: string;
  goalPerWeek: number;
  logs: Record<string, boolean>; // YYYY-MM-DD -> true
  createdAt: string;
}

/* Finanzas personales (ARS) */
export interface Transaction {
  id: string;
  type: 'ingreso' | 'gasto';
  kind: 'fijo' | 'variable';
  category: string;
  description: string;
  amount: number;
  date: string;
  paid: boolean;
}

export interface DebtItem {
  id: string;
  name: string;
  totalAmount: number;
  installmentsTotal: number;
  installmentsPaid: number;
  installmentAmount: number;
  dueDay: number;
}

export interface SavingGoal {
  id: string;
  name: string;
  target: number;
  saved: number;
  targetDate?: string;
}

/* Metas / Wishlist / Vision Board */
export interface GoalItem {
  id: string;
  title: string;
  kind: 'meta' | 'wishlist' | 'viaje' | 'proyecto';
  horizon: 'corto' | 'mediano' | 'largo';
  progress: number;
  targetDate?: string;
  imageUrl?: string;
  notes?: string;
}

/* Espacio personal */
export interface PersonalEntry {
  id: string;
  kind: 'diario' | 'recuerdo' | 'carta' | 'fecha_importante';
  title: string;
  content: string;
  date: string;
  imageUrl?: string;
  tag?: string;
}

/* IA */
export interface PromptItem {
  id: string;
  title: string;
  category: string;
  content: string;
  favorite: boolean;
}

export interface SavedAIQuery {
  id: string;
  prompt: string;
  response: string;
  date: string;
  model?: string;
}

/* Configuración de apariencia y preferencias */
export interface AppSettings {
  userName: string;
  projectTitle: string;
  theme: 'clasico' | 'salvia' | 'espresso' | 'rio';
  darkMode: boolean;
  paperStyle: 'plain' | 'textured' | 'dotted' | 'grid' | 'lined';
  patternOpacity: number; // 0.08 a 0.55
  patternSize: number; // 16 a 36
  fontPreset: 'editorial' | 'serif' | 'clean';
  bgScene?: 'none' | 'bariloche' | 'chalten' | 'cajon' | 'hieloazul';
  bgSceneOpacity?: number; // 0 a 1
  showArgDetails: boolean;
  showSubtleFandom: boolean;
  currency: string;
  monthlyBudget: number;
  language: 'es-AR' | 'es' | 'en';
  timezone: string;
  visibleModules: Record<SectionId, boolean>;
  pinEnabled: boolean;
  pinHash?: string;
  geminiApiKey?: string;
  supabaseUrl?: string;
  supabaseAnonKey?: string;
  cloudAutoSync?: boolean;
  lastCloudSync?: string;
}

export interface AppState {
  version: number;
  lastSaved: string;
  settings: AppSettings;
  taskCategories: TaskCategory[];
  tasks: Task[];
  events: CalendarEvent[];
  postIts: PostItNote[];
  countdowns: Countdown[];
  shortcuts: Shortcut[];
  notifications: NotificationItem[];
  // Trabajo
  contentPosts: ContentPost[];
  workProjects: WorkProject[];
  workContacts: WorkContact[];
  workEmails: WorkEmailLog[];
  workDocs: WorkDoc[];
  workChecklists: ChecklistItem[];
  // Académico
  subjects: Subject[];
  exams: AcademicExam[];
  grades: Grade[];
  studyNotes: StudyNote[];
  // Roadmaps
  roadmapCategories: RoadmapCategory[];
  courses: Course[];
  // Hábitos
  habits: Habit[];
  // Finanzas
  transactions: Transaction[];
  debts: DebtItem[];
  savingGoals: SavingGoal[];
  // Metas
  goals: GoalItem[];
  // Personal
  personalEntries: PersonalEntry[];
  // IA
  prompts: PromptItem[];
  savedAIQueries: SavedAIQuery[];
}
