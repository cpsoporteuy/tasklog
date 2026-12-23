import {
  AppDataPayload,
  AppSettings,
  BackgroundPreset,
  EisenhowerQuadrant,
  TaskItem,
  TaskList,
  WidgetConfig,
} from '../types/tasks';

const backgroundAsset = (filename: string) =>
  `${import.meta.env.BASE_URL}src/assets/images/${filename}`;

export const BACKGROUND_PRESETS: BackgroundPreset[] = [
  {
    id: 'alpine-mist',
    name: 'Niebla Alpina',
    category: 'paisaje',
    type: 'image',
    value: backgroundAsset('bg_alpine_mist_1797727349341.jpg'),
    thumbnail: backgroundAsset('bg_alpine_mist_1797727349341.jpg'),
  },
  {
    id: 'botanical-sage',
    name: 'Estudio Botánico',
    category: 'paisaje',
    type: 'image',
    value: backgroundAsset('bg_botanical_sage_1797727350419.jpg'),
    thumbnail: backgroundAsset('bg_botanical_sage_1797727350419.jpg'),
  },
  {
    id: 'midnight-aurora',
    name: 'Aurora Nórdica',
    category: 'paisaje',
    type: 'image',
    value: backgroundAsset('bg_midnight_aurora_1797727349850.jpg'),
    thumbnail: backgroundAsset('bg_midnight_aurora_1797727349850.jpg'),
  },
  {
    id: 'warm-dunes',
    name: 'Dunas al Crepúsculo',
    category: 'paisaje',
    type: 'image',
    value: backgroundAsset('bg_warm_dunes_1797727350064.jpg'),
    thumbnail: backgroundAsset('bg_warm_dunes_1797727350064.jpg'),
  },
  {
    id: 'minimal-clean',
    name: 'Lienzo Puro',
    category: 'minimal',
    type: 'solid',
    value: '#f8fafc',
    darkValue: '#090d16',
  },
  {
    id: 'nordic-slate',
    name: 'Bruma Nórdica',
    category: 'gradiente',
    type: 'gradient',
    value: 'linear-gradient(135deg, #eef2f7 0%, #dbe6f2 50%, #edf3f8 100%)',
    darkValue: 'linear-gradient(135deg, #0b1120 0%, #131f38 55%, #0f172a 100%)',
  },
  {
    id: 'sage-horizon',
    name: 'Horizonte Salvia',
    category: 'gradiente',
    type: 'gradient',
    value: 'linear-gradient(135deg, #f0f5f2 0%, #dce8e2 55%, #eef2ef 100%)',
    darkValue: 'linear-gradient(135deg, #0b1512 0%, #132520 55%, #0c1412 100%)',
  },
];

export const QUADRANT_META: Record<
  EisenhowerQuadrant,
  {
    label: string;
    shortLabel: string;
    description: string;
    dotColor: string;
    textColor: string;
    borderColor: string;
    surfaceTint: string;
  }
> = {
  do: {
    label: 'Hacer',
    shortLabel: 'Urgente e importante',
    description: 'Crisis, entregas inmediatas y tareas de máximo impacto hoy.',
    dotColor: 'bg-rose-600 dark:bg-rose-500',
    textColor: 'text-rose-700 dark:text-rose-400',
    borderColor: 'border-rose-200/80 dark:border-rose-900/60',
    surfaceTint: 'bg-rose-50/70 dark:bg-rose-950/25',
  },
  schedule: {
    label: 'Planificar',
    shortLabel: 'Importante, no urgente',
    description: 'Objetivos estratégicos, aprendizaje y proyectos de alto valor.',
    dotColor: 'bg-blue-600 dark:bg-blue-500',
    textColor: 'text-blue-700 dark:text-blue-400',
    borderColor: 'border-blue-200/80 dark:border-blue-900/60',
    surfaceTint: 'bg-blue-50/70 dark:bg-blue-950/25',
  },
  delegate: {
    label: 'Delegar',
    shortLabel: 'Urgente, no importante',
    description: 'Interrupciones, trámites y tareas que otros pueden resolver.',
    dotColor: 'bg-amber-600 dark:bg-amber-500',
    textColor: 'text-amber-700 dark:text-amber-400',
    borderColor: 'border-amber-200/80 dark:border-amber-900/60',
    surfaceTint: 'bg-amber-50/70 dark:bg-amber-950/25',
  },
  eliminate: {
    label: 'Posponer',
    shortLabel: 'Ni urgente ni importante',
    description: 'Ideas secundarias o pendientes de bajo impacto para revisar luego.',
    dotColor: 'bg-slate-500 dark:bg-slate-400',
    textColor: 'text-slate-600 dark:text-slate-400',
    borderColor: 'border-slate-200/80 dark:border-slate-800',
    surfaceTint: 'bg-slate-100/70 dark:bg-slate-900/40',
  },
};

export const LIST_COLORS = [
  '#1a73e8',
  '#0f9d58',
  '#d97706',
  '#dc2626',
  '#7c3aed',
  '#0891b2',
];

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getTomorrowIso(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function createInitialData(): AppDataPayload {
  const now = Date.now();
  const today = getTodayIso();
  const tomorrow = getTomorrowIso();

  const lists: TaskList[] = [
    {id: 'list-my-tasks', name: 'Mis tareas', color: '#1a73e8', order: 0, createdAt: now},
    {id: 'list-work', name: 'Trabajo', color: '#0f9d58', order: 1, createdAt: now},
    {id: 'list-personal', name: 'Personal', color: '#d97706', order: 2, createdAt: now},
  ];

  const tasks: TaskItem[] = [
    {
      id: 'task-1',
      listId: 'list-my-tasks',
      title: 'Revisar propuesta trimestral con el equipo',
      notes: 'Confirmar fechas de entrega y presupuesto antes de la reunión.',
      completed: false,
      starred: true,
      dueDate: today,
      dueTime: '17:30',
      reminderEnabled: true,
      quadrant: 'do',
      subtasks: [
        {id: 'sub-1', title: 'Actualizar métricas de cierre', completed: true, createdAt: now},
        {id: 'sub-2', title: 'Enviar borrador por correo', completed: false, createdAt: now},
      ],
      order: 0,
      createdAt: now - 3600000,
      updatedAt: now - 1800000,
    },
    {
      id: 'task-2',
      listId: 'list-my-tasks',
      title: 'Planificar objetivos semanales en la matriz',
      notes: 'Separar entregas urgentes de proyectos de largo plazo.',
      completed: false,
      starred: true,
      dueDate: today,
      dueTime: '19:00',
      reminderEnabled: true,
      quadrant: 'schedule',
      subtasks: [],
      order: 1,
      createdAt: now - 3200000,
      updatedAt: now - 1600000,
    },
    {
      id: 'task-3',
      listId: 'list-work',
      title: 'Responder solicitudes de soporte pendientes',
      notes: 'Asignar tickets de facturación a administración.',
      completed: false,
      starred: false,
      dueDate: tomorrow,
      dueTime: '10:00',
      reminderEnabled: false,
      quadrant: 'delegate',
      delegatedTo: 'Administración',
      subtasks: [],
      order: 2,
      createdAt: now - 2800000,
      updatedAt: now - 1200000,
    },
    {
      id: 'task-4',
      listId: 'list-personal',
      title: 'Comprar café en grano y fruta para la semana',
      notes: '',
      completed: false,
      starred: false,
      dueDate: tomorrow,
      quadrant: 'schedule',
      subtasks: [
        {id: 'sub-3', title: 'Café tostado medio', completed: false, createdAt: now},
        {id: 'sub-4', title: 'Manzanas y bananas', completed: false, createdAt: now},
      ],
      order: 3,
      createdAt: now - 2400000,
      updatedAt: now - 900000,
    },
    {
      id: 'task-5',
      listId: 'list-personal',
      title: 'Ordenar archivos antiguos de descargas',
      notes: 'Revisar carpetas del año pasado cuando haya tiempo libre.',
      completed: false,
      starred: false,
      quadrant: 'eliminate',
      subtasks: [],
      order: 4,
      createdAt: now - 2000000,
      updatedAt: now - 600000,
    },
    {
      id: 'task-6',
      listId: 'list-my-tasks',
      title: 'Configurar respaldo automático en el dispositivo',
      notes: 'Guardado localmente en IndexedDB con instantáneas automáticas.',
      completed: true,
      completedAt: now - 300000,
      starred: false,
      dueDate: today,
      quadrant: 'do',
      subtasks: [],
      order: 5,
      createdAt: now - 5000000,
      updatedAt: now - 300000,
    },
  ];

  const widgets: WidgetConfig[] = [
    {
      id: 'w-quick-list',
      type: 'quick-list',
      title: 'Lista rápida',
      enabled: true,
      size: 'large',
      style: 'glass',
      accent: 'blue',
      listId: 'list-my-tasks',
      order: 0,
    },
    {
      id: 'w-progress',
      type: 'daily-progress',
      title: 'Progreso de hoy',
      enabled: true,
      size: 'compact',
      style: 'glass',
      accent: 'emerald',
      order: 1,
    },
    {
      id: 'w-matrix',
      type: 'matrix-focus',
      title: 'Foco urgente',
      enabled: true,
      size: 'compact',
      style: 'tinted',
      accent: 'rose',
      order: 2,
    },
    {
      id: 'w-alerts',
      type: 'upcoming-alerts',
      title: 'Próximos recordatorios',
      enabled: true,
      size: 'wide',
      style: 'glass',
      accent: 'amber',
      order: 3,
    },
    {
      id: 'w-note',
      type: 'daily-note',
      title: 'Intención del día',
      enabled: true,
      size: 'compact',
      style: 'solid',
      accent: 'slate',
      order: 4,
    },
  ];

  const settings: AppSettings = {
    theme:
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light',
    backgroundId: 'alpine-mist',
    glassOpacity: 88,
    backgroundBlur: true,
    autoBackupEnabled: true,
    notificationsEnabled: true,
    soundEnabled: true,
    dailyFocusNote: 'Priorizar lo importante antes que lo urgente.',
    lastBackupAt: now,
  };

  return {
    version: 1,
    exportedAt: now,
    lists,
    tasks,
    widgets,
    settings,
  };
}
