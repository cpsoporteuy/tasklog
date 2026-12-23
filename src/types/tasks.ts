export type EisenhowerQuadrant = 'do' | 'schedule' | 'delegate' | 'eliminate';

export interface SubTask {
  id: string;
  title: string;
  completed: boolean;
  createdAt: number;
}

export interface TaskItem {
  id: string;
  listId: string;
  title: string;
  notes: string;
  completed: boolean;
  completedAt?: number;
  starred: boolean;
  dueDate?: string; // YYYY-MM-DD
  dueTime?: string; // HH:mm
  reminderEnabled?: boolean;
  notifiedAt?: number;
  quadrant: EisenhowerQuadrant;
  delegatedTo?: string;
  subtasks: SubTask[];
  order: number;
  createdAt: number;
  updatedAt: number;
}

export interface TaskList {
  id: string;
  name: string;
  color: string;
  order: number;
  createdAt: number;
}

export type WidgetType =
  | 'quick-list'
  | 'matrix-focus'
  | 'daily-progress'
  | 'upcoming-alerts'
  | 'daily-note';

export type WidgetSize = 'compact' | 'wide' | 'large';
export type WidgetStyle = 'glass' | 'solid' | 'tinted';
export type WidgetAccent = 'blue' | 'emerald' | 'amber' | 'rose' | 'slate';

export interface WidgetConfig {
  id: string;
  type: WidgetType;
  title: string;
  enabled: boolean;
  size: WidgetSize;
  style: WidgetStyle;
  accent: WidgetAccent;
  listId?: string;
  order: number;
}

export interface BackgroundPreset {
  id: string;
  name: string;
  category: 'paisaje' | 'minimal' | 'gradiente' | 'personalizado';
  type: 'solid' | 'gradient' | 'image';
  value: string;
  darkValue?: string;
  thumbnail?: string;
}

export interface AppSettings {
  theme: 'light' | 'dark';
  backgroundId: string;
  customBackgroundDataUrl?: string;
  glassOpacity: number; // 70 - 96
  backgroundBlur: boolean;
  autoBackupEnabled: boolean;
  notificationsEnabled: boolean;
  soundEnabled: boolean;
  dailyFocusNote: string;
  lastBackupAt?: number;
}

export interface AppDataPayload {
  version: number;
  exportedAt: number;
  lists: TaskList[];
  tasks: TaskItem[];
  widgets: WidgetConfig[];
  settings: AppSettings;
}

export interface BackupSnapshot {
  id: string;
  createdAt: number;
  reason: 'auto' | 'manual';
  taskCount: number;
  completedCount: number;
  listCount: number;
  payload: AppDataPayload;
}

export type ActiveView = 'tasks' | 'matrix' | 'widgets';

export type SortMode = 'manual' | 'dueDate' | 'starred' | 'quadrant';

export interface InAppNotification {
  id: string;
  taskId: string;
  title: string;
  body: string;
  timeLabel: string;
}
