import React, {useState} from 'react';
import {
  ArrowDown,
  ArrowUp,
  Bell,
  Check,
  ExternalLink,
  Eye,
  EyeOff,
  Flame,
  Plus,
  SlidersHorizontal,
  Star,
} from 'lucide-react';
import {
  TaskItem,
  TaskList,
  WidgetAccent,
  WidgetConfig,
  WidgetSize,
  WidgetStyle,
} from '../types/tasks';
import {formatDueDate, getTodayIso} from '../utils/dates';
import {PWAInstallButton} from './PWAInstallButton';

interface WidgetsHomeViewProps {
  widgets: WidgetConfig[];
  tasks: TaskItem[];
  lists: TaskList[];
  dailyFocusNote: string;
  onUpdateDailyFocusNote: (note: string) => void;
  onUpdateWidget: (id: string, patch: Partial<WidgetConfig>) => void;
  onMoveWidget: (id: string, direction: 'up' | 'down') => void;
  onToggleComplete: (id: string) => void;
  onToggleStar: (id: string) => void;
  onQuickAddTask: (title: string, listId: string) => void;
  onOpenStandaloneWidget: () => void;
  isStandaloneMode?: boolean;
  onExitStandaloneWidget?: () => void;
}

const ACCENT_MAP: Record<
  WidgetAccent,
  {ring: string; text: string; tintedBg: string; dot: string}
> = {
  blue: {
    ring: '#2563eb',
    text: 'text-blue-600 dark:text-blue-400',
    tintedBg: 'bg-blue-50/90 dark:bg-blue-950/55 border-blue-200/80 dark:border-blue-800/70',
    dot: 'bg-blue-600',
  },
  emerald: {
    ring: '#059669',
    text: 'text-emerald-600 dark:text-emerald-400',
    tintedBg: 'bg-emerald-50/90 dark:bg-emerald-950/55 border-emerald-200/80 dark:border-emerald-800/70',
    dot: 'bg-emerald-600',
  },
  amber: {
    ring: '#d97706',
    text: 'text-amber-600 dark:text-amber-400',
    tintedBg: 'bg-amber-50/90 dark:bg-amber-950/55 border-amber-200/80 dark:border-amber-800/70',
    dot: 'bg-amber-600',
  },
  rose: {
    ring: '#e11d48',
    text: 'text-rose-600 dark:text-rose-400',
    tintedBg: 'bg-rose-50/90 dark:bg-rose-950/55 border-rose-200/80 dark:border-rose-800/70',
    dot: 'bg-rose-600',
  },
  slate: {
    ring: '#475569',
    text: 'text-slate-700 dark:text-slate-300',
    tintedBg: 'bg-slate-100/90 dark:bg-slate-800/85 border-slate-300/80 dark:border-slate-700',
    dot: 'bg-slate-600',
  },
};

export const WidgetsHomeView: React.FC<WidgetsHomeViewProps> = ({
  widgets,
  tasks,
  lists,
  dailyFocusNote,
  onUpdateDailyFocusNote,
  onUpdateWidget,
  onMoveWidget,
  onToggleComplete,
  onToggleStar,
  onQuickAddTask,
  onOpenStandaloneWidget,
  isStandaloneMode = false,
  onExitStandaloneWidget,
}) => {
  const [customizing, setCustomizing] = useState(false);
  const [quickTaskDraft, setQuickTaskDraft] = useState('');

  const sortedWidgets = [...widgets].sort((a, b) => a.order - b.order);
  const visibleWidgets = customizing ? sortedWidgets : sortedWidgets.filter((w) => w.enabled);

  const todayIso = getTodayIso();
  const totalTasks = tasks.length;
  const completedCount = tasks.filter((t) => t.completed).length;
  const pendingCount = totalTasks - completedCount;
  const todayPending = tasks.filter((t) => !t.completed && t.dueDate === todayIso).length;
  const completionPct = totalTasks > 0 ? Math.round((completedCount / totalTasks) * 100) : 0;

  const urgentTasks = tasks.filter((t) => !t.completed && t.quadrant === 'do');
  const upcomingTasks = tasks
    .filter((t) => !t.completed && t.dueDate)
    .sort((a, b) => {
      const cmp = (a.dueDate || '').localeCompare(b.dueDate || '');
      if (cmp !== 0) return cmp;
      return (a.dueTime || '99:99').localeCompare(b.dueTime || '99:99');
    })
    .slice(0, 5);

  const getSizeClass = (size: WidgetSize) => {
    if (size === 'large') return 'md:col-span-2 lg:row-span-2';
    if (size === 'wide') return 'md:col-span-2';
    return 'md:col-span-1';
  };

  const getStyleClass = (style: WidgetStyle, accent: WidgetAccent) => {
    if (style === 'solid') {
      return 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800';
    }
    if (style === 'tinted') {
      return `${ACCENT_MAP[accent].tintedBg} backdrop-blur-xl`;
    }
    return 'bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border-white/60 dark:border-slate-700/70';
  };

  return (
    <div className="max-w-6xl mx-auto w-full space-y-5">
      {/* Header control strip */}
      <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800/90 bg-white/85 dark:bg-slate-900/85 backdrop-blur-xl px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            {isStandaloneMode ? 'Widget de inicio' : 'Widgets para tu pantalla de inicio'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Personaliza tamaños, estilos, colores y fija tu tablero interactivo en el inicio.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setCustomizing((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
              customizing
                ? 'bg-blue-600 text-white border-blue-600'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-200/70 dark:hover:bg-slate-700'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>{customizing ? 'Finalizar edición' : 'Personalizar widgets'}</span>
          </button>

          {!isStandaloneMode ? (
            <button
              type="button"
              onClick={onOpenStandaloneWidget}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:opacity-90 transition-opacity cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Vista widget limpia</span>
            </button>
          ) : (
            onExitStandaloneWidget && (
              <button
                type="button"
                onClick={onExitStandaloneWidget}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:opacity-90 transition-opacity cursor-pointer"
              >
                <span>Abrir app completa</span>
              </button>
            )
          )}
        </div>
      </div>

      {/* Customizable Home Screen Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 auto-rows-min">
        {visibleWidgets.map((widget, idx) => {
          const accent = ACCENT_MAP[widget.accent];
          const sizeClass = getSizeClass(widget.size);
          const styleClass = getStyleClass(widget.style, widget.accent);

          return (
            <div
              key={widget.id}
              className={`${sizeClass} ${styleClass} rounded-3xl border shadow-sm p-5 flex flex-col justify-between transition-all ${
                !widget.enabled ? 'opacity-55' : ''
              }`}
            >
              {/* Widget Header + Optional Customization Controls */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className={`w-2 h-2 rounded-full shrink-0 ${accent.dot}`} />
                    <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {widget.title}
                    </h2>
                  </div>

                  {customizing && (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onMoveWidget(widget.id, 'up')}
                        disabled={idx === 0}
                        aria-label="Subir widget"
                        className="p-1 rounded-lg text-slate-500 hover:bg-slate-900/10 dark:hover:bg-white/10 disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onMoveWidget(widget.id, 'down')}
                        disabled={idx === visibleWidgets.length - 1}
                        aria-label="Bajar widget"
                        className="p-1 rounded-lg text-slate-500 hover:bg-slate-900/10 dark:hover:bg-white/10 disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateWidget(widget.id, {enabled: !widget.enabled})}
                        aria-label={widget.enabled ? 'Ocultar widget' : 'Mostrar widget'}
                        className="p-1 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-900/10 dark:hover:bg-white/10 cursor-pointer"
                      >
                        {widget.enabled ? (
                          <Eye className="w-3.5 h-3.5" />
                        ) : (
                          <EyeOff className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  )}
                </div>

                {customizing && (
                  <div className="p-3 rounded-2xl bg-slate-900/[0.04] dark:bg-white/[0.05] border border-slate-200/70 dark:border-slate-700/70 space-y-2.5 text-xs">
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                          Tamaño
                        </label>
                        <select
                          value={widget.size}
                          onChange={(e) =>
                            onUpdateWidget(widget.id, {size: e.target.value as WidgetSize})
                          }
                          className="w-full px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200"
                        >
                          <option value="compact">Compacto (1x1)</option>
                          <option value="wide">Ancho (2x1)</option>
                          <option value="large">Grande (2x2)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                          Estilo visual
                        </label>
                        <select
                          value={widget.style}
                          onChange={(e) =>
                            onUpdateWidget(widget.id, {style: e.target.value as WidgetStyle})
                          }
                          className="w-full px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200"
                        >
                          <option value="glass">Cristal</option>
                          <option value="solid">Sólido</option>
                          <option value="tinted">Acentuado</option>
                        </select>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">Color</span>
                      <div className="flex items-center gap-1.5">
                        {(Object.keys(ACCENT_MAP) as WidgetAccent[]).map((colorKey) => (
                          <button
                            key={colorKey}
                            type="button"
                            onClick={() => onUpdateWidget(widget.id, {accent: colorKey})}
                            aria-label={`Acento ${colorKey}`}
                            className={`w-4 h-4 rounded-full ${ACCENT_MAP[colorKey].dot} cursor-pointer ${
                              widget.accent === colorKey
                                ? 'ring-2 ring-offset-1 ring-slate-500 scale-110'
                                : ''
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    {widget.type === 'quick-list' && (
                      <div>
                        <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                          Lista vinculada
                        </label>
                        <select
                          value={widget.listId || lists[0]?.id}
                          onChange={(e) => onUpdateWidget(widget.id, {listId: e.target.value})}
                          className="w-full px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200"
                        >
                          {lists.map((l) => (
                            <option key={l.id} value={l.id}>
                              {l.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>
                )}

                {/* Widget Content by Type */}
                {widget.type === 'quick-list' && (
                  <div className="space-y-3">
                    {(() => {
                      const activeListId = widget.listId || lists[0]?.id || 'list-my-tasks';
                      const listObj = lists.find((l) => l.id === activeListId);
                      const listTasks = tasks
                        .filter((t) => !t.completed && t.listId === activeListId)
                        .sort((a, b) => a.order - b.order)
                        .slice(0, 6);

                      return (
                        <>
                          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                            <span>{listObj?.name || 'Mis tareas'}</span>
                            <span className="font-mono-num">{listTasks.length} activas</span>
                          </div>

                          <div className="divide-y divide-slate-200/60 dark:divide-slate-800/70">
                            {listTasks.length > 0 ? (
                              listTasks.map((t) => (
                                <div
                                  key={t.id}
                                  className="py-2 flex items-center gap-2.5 group"
                                >
                                  <button
                                    type="button"
                                    onClick={() => onToggleComplete(t.id)}
                                    aria-label="Completar"
                                    className="w-[18px] h-[18px] rounded-full border-2 border-slate-400 dark:border-slate-500 hover:border-blue-600 flex items-center justify-center shrink-0 cursor-pointer"
                                  />
                                  <span className="flex-1 text-sm text-slate-800 dark:text-slate-100 truncate">
                                    {t.title}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => onToggleStar(t.id)}
                                    aria-label="Destacar"
                                    className={`p-1 rounded cursor-pointer ${
                                      t.starred ? 'text-amber-500' : 'text-slate-300 dark:text-slate-600 hover:text-amber-500'
                                    }`}
                                  >
                                    <Star className={`w-3.5 h-3.5 ${t.starred ? 'fill-amber-500' : ''}`} />
                                  </button>
                                </div>
                              ))
                            ) : (
                              <p className="py-6 text-center text-xs text-slate-400">
                                Lista completada. Agrega una tarea abajo.
                              </p>
                            )}
                          </div>

                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              if (!quickTaskDraft.trim()) return;
                              onQuickAddTask(quickTaskDraft.trim(), activeListId);
                              setQuickTaskDraft('');
                            }}
                            className="flex items-center gap-2 pt-1"
                          >
                            <input
                              type="text"
                              value={quickTaskDraft}
                              onChange={(e) => setQuickTaskDraft(e.target.value)}
                              placeholder="Nueva tarea rápida..."
                              className="flex-1 px-3 py-2 rounded-xl text-xs bg-slate-900/[0.04] dark:bg-white/[0.06] border border-slate-200/70 dark:border-slate-700/70 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                            <button
                              type="submit"
                              aria-label="Agregar tarea"
                              className="p-2 rounded-xl bg-blue-600 text-white hover:bg-blue-700 cursor-pointer"
                            >
                              <Plus className="w-4 h-4" />
                            </button>
                          </form>
                        </>
                      );
                    })()}
                  </div>
                )}

                {widget.type === 'daily-progress' && (
                  <div className="flex items-center gap-5 pt-2">
                    <div className="relative w-20 h-20 shrink-0">
                      <svg viewBox="0 0 80 80" className="w-full h-full -rotate-90">
                        <circle
                          cx="40"
                          cy="40"
                          r="32"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="7"
                          className="text-slate-200 dark:text-slate-800"
                        />
                        <circle
                          cx="40"
                          cy="40"
                          r="32"
                          fill="none"
                          stroke={accent.ring}
                          strokeWidth="7"
                          strokeLinecap="round"
                          strokeDasharray={2 * Math.PI * 32}
                          strokeDashoffset={
                            2 * Math.PI * 32 * (1 - completionPct / 100)
                          }
                          className="transition-all duration-500"
                        />
                      </svg>
                      <span className="absolute inset-0 flex items-center justify-center text-base font-bold font-mono-num text-slate-900 dark:text-slate-100">
                        {completionPct}%
                      </span>
                    </div>

                    <div className="space-y-1.5 text-xs">
                      <div className="flex items-center justify-between gap-4">
                        <span className="text-slate-500 dark:text-slate-400">Pendientes</span>
                        <span className="font-mono-num font-semibold text-slate-900 dark:text-slate-100">
                          {pendingCount}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-4">
                        <span className="text-slate-500 dark:text-slate-400">Para hoy</span>
                        <span className={`font-mono-num font-semibold ${accent.text}`}>
                          {todayPending}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-4">
                        <span className="text-slate-500 dark:text-slate-400">Completadas</span>
                        <span className="font-mono-num font-semibold text-slate-900 dark:text-slate-100">
                          {completedCount}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {widget.type === 'matrix-focus' && (
                  <div className="space-y-2 pt-1">
                    <div className="flex items-center gap-1.5 text-xs text-rose-600 dark:text-rose-400 font-medium">
                      <Flame className="w-3.5 h-3.5" />
                      <span>Hacer · {urgentTasks.length} críticas</span>
                    </div>
                    {urgentTasks.length > 0 ? (
                      <div className="space-y-1.5">
                        {urgentTasks.slice(0, 4).map((t) => (
                          <div key={t.id} className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onToggleComplete(t.id)}
                              aria-label="Completar tarea urgente"
                              className="w-4 h-4 rounded-full border-2 border-rose-500/70 hover:bg-rose-500/15 shrink-0 cursor-pointer"
                            />
                            <span className="text-sm text-slate-800 dark:text-slate-100 truncate">
                              {t.title}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-500 dark:text-slate-400 py-3">
                        Sin tareas urgentes pendientes. Buen control del día.
                      </p>
                    )}
                  </div>
                )}

                {widget.type === 'upcoming-alerts' && (
                  <div className="space-y-2 pt-1">
                    {upcomingTasks.length > 0 ? (
                      <div className="divide-y divide-slate-200/60 dark:divide-slate-800/70">
                        {upcomingTasks.map((t) => {
                          const due = formatDueDate(t.dueDate, t.dueTime);
                          return (
                            <div
                              key={t.id}
                              className="py-2 flex items-center justify-between gap-3"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <Bell
                                  className={`w-3.5 h-3.5 shrink-0 ${
                                    t.reminderEnabled
                                      ? 'text-amber-500'
                                      : 'text-slate-400'
                                  }`}
                                />
                                <span className="text-sm text-slate-800 dark:text-slate-100 truncate">
                                  {t.title}
                                </span>
                              </div>
                              <span
                                className={`text-xs font-mono-num shrink-0 ${
                                  due.isOverdue
                                    ? 'text-rose-600 dark:text-rose-400 font-medium'
                                    : 'text-slate-500 dark:text-slate-400'
                                }`}
                              >
                                {due.label}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-500 dark:text-slate-400 py-4">
                        No hay tareas con fecha programada próximamente.
                      </p>
                    )}
                  </div>
                )}

                {widget.type === 'daily-note' && (
                  <div className="pt-1">
                    <textarea
                      value={dailyFocusNote}
                      onChange={(e) => onUpdateDailyFocusNote(e.target.value)}
                      rows={3}
                      placeholder="Escribe tu prioridad principal del día..."
                      className="w-full bg-transparent text-sm leading-relaxed text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none resize-none"
                    />
                    <div className="mt-1 flex items-center gap-1 text-[11px] text-slate-400">
                      <Check className="w-3 h-3" />
                      <span>Guardado automáticamente</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Home screen pinning & PWA guide */}
      {!isStandaloneMode && (
        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800/90 bg-white/85 dark:bg-slate-900/85 backdrop-blur-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm">
          <div className="space-y-1 max-w-2xl">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Lleva tus widgets a la pantalla de inicio del dispositivo
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Instala TaskLog como app PWA para acceder desde tu pantalla de inicio sin conexión, o abre la Vista Widget Limpia y créale un acceso directo en tu móvil o escritorio.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="w-44">
              <PWAInstallButton />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
