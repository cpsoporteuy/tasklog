import React, {useEffect, useRef, useState} from 'react';
import {
  ArrowDown,
  ArrowUp,
  Bell,
  Calendar,
  Check,
  ChevronDown,
  ChevronRight,
  CornerDownRight,
  MessageCircle,
  Plus,
  Star,
  Trash2,
} from 'lucide-react';
import {QUADRANT_META} from '../data/presets';
import {EisenhowerQuadrant, TaskItem, TaskList} from '../types/tasks';
import {formatDueDate, getTodayIso, getTomorrowIso} from '../utils/dates';
import {buildWhatsAppUrl} from '../utils/whatsapp';
import {DelegationPanel} from './DelegationPanel';

const QUADRANTS: EisenhowerQuadrant[] = ['do', 'schedule', 'delegate', 'eliminate'];

interface TaskItemRowProps {
  task: TaskItem;
  lists: TaskList[];
  showListName?: boolean;
  isFocused?: boolean;
  canMoveUp?: boolean;
  canMoveDown?: boolean;
  onToggleComplete: (id: string) => void;
  onToggleStar: (id: string) => void;
  onUpdateTask: (id: string, patch: Partial<TaskItem>) => void;
  onDeleteTask: (id: string) => void;
  onAddSubtask: (taskId: string, title: string) => void;
  onToggleSubtask: (taskId: string, subtaskId: string) => void;
  onDeleteSubtask: (taskId: string, subtaskId: string) => void;
  onMoveTask?: (id: string, direction: 'up' | 'down') => void;
}

export const TaskItemRow: React.FC<TaskItemRowProps> = ({
  task,
  lists,
  showListName = false,
  isFocused = false,
  canMoveUp = false,
  canMoveDown = false,
  onToggleComplete,
  onToggleStar,
  onUpdateTask,
  onDeleteTask,
  onAddSubtask,
  onToggleSubtask,
  onDeleteSubtask,
  onMoveTask,
}) => {
  const [expanded, setExpanded] = useState(isFocused);
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');
  const [addingSubtask, setAddingSubtask] = useState(false);
  const rowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isFocused) return;
    setExpanded(true);
    const timer = setTimeout(() => {
      rowRef.current?.scrollIntoView({behavior: 'smooth', block: 'center'});
    }, 60);
    return () => clearTimeout(timer);
  }, [isFocused]);

  const dueInfo = formatDueDate(task.dueDate, task.dueTime);
  const quadrantInfo = QUADRANT_META[task.quadrant];
  const taskList = lists.find((l) => l.id === task.listId);
  const completedSubCount = task.subtasks.filter((s) => s.completed).length;

  const handleSubtaskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newSubtaskTitle.trim();
    if (!trimmed) return;
    onAddSubtask(task.id, trimmed);
    setNewSubtaskTitle('');
  };

  return (
    <div
      ref={rowRef}
      className={`group border-b border-slate-200/70 dark:border-slate-800/80 last:border-b-0 transition-colors ${
        isFocused
          ? 'bg-blue-50/80 dark:bg-blue-950/35 ring-1 ring-inset ring-blue-500/40'
          : expanded
            ? 'bg-slate-50/70 dark:bg-slate-800/35'
            : 'hover:bg-slate-900/[0.025] dark:hover:bg-white/[0.025]'
      }`}
    >
      <div className="flex items-start gap-3 px-4 py-3">
        {/* Google Tasks signature circular checkbox */}
        <button
          type="button"
          onClick={() => onToggleComplete(task.id)}
          aria-label={task.completed ? 'Marcar como pendiente' : 'Completar tarea'}
          className={`mt-0.5 w-[22px] h-[22px] rounded-full border-2 flex items-center justify-center shrink-0 transition-all cursor-pointer ${
            task.completed
              ? 'bg-blue-600 border-blue-600 text-white animate-check-pop'
              : 'border-slate-400 dark:border-slate-500 hover:border-blue-600 dark:hover:border-blue-400 hover:bg-blue-600/10'
          }`}
        >
          {task.completed && <Check className="w-3.5 h-3.5 stroke-[2.75]" />}
        </button>

        {/* Main task body */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="flex-1 text-left cursor-pointer focus:outline-none"
            >
              <p
                className={`text-[15px] leading-snug break-words transition-colors ${
                  task.completed
                    ? 'line-through text-slate-400 dark:text-slate-500'
                    : 'text-slate-900 dark:text-slate-100 font-medium'
                }`}
              >
                {task.title}
              </p>

              {!expanded && task.notes && (
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                  {task.notes}
                </p>
              )}

              {/* Zero-pill clean unboxed metadata with typographic separators */}
              {(dueInfo.label ||
                task.quadrant !== 'schedule' ||
                (showListName && taskList) ||
                task.subtasks.length > 0 ||
                task.reminderEnabled) && (
                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {dueInfo.label && (
                    <span
                      className={`inline-flex items-center gap-1 font-mono-num ${
                        dueInfo.isOverdue && !task.completed
                          ? 'text-rose-600 dark:text-rose-400 font-medium'
                          : dueInfo.isToday && !task.completed
                            ? 'text-blue-600 dark:text-blue-400 font-medium'
                            : ''
                      }`}
                    >
                      <Calendar className="w-3 h-3 shrink-0" />
                      <span>{dueInfo.label}</span>
                    </span>
                  )}

                  {task.reminderEnabled && task.dueTime && !task.completed && (
                    <>
                      {dueInfo.label && <span aria-hidden="true">·</span>}
                      <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400">
                        <Bell className="w-3 h-3 shrink-0" />
                        <span>Aviso</span>
                      </span>
                    </>
                  )}

                  {(dueInfo.label || (task.reminderEnabled && task.dueTime)) && (
                    <span aria-hidden="true">·</span>
                  )}
                  <span className={`inline-flex items-center gap-1.5 ${quadrantInfo.textColor}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${quadrantInfo.dotColor}`} />
                    <span>
                      {quadrantInfo.label}
                      {task.quadrant === 'delegate' && task.delegatedTo?.trim()
                        ? ` a ${task.delegatedTo.trim()}`
                        : ''}
                    </span>
                  </span>

                  {showListName && taskList && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{taskList.name}</span>
                    </>
                  )}

                  {task.subtasks.length > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-num">
                        {completedSubCount}/{task.subtasks.length} subtareas
                      </span>
                    </>
                  )}
                </div>
              )}
            </button>

            {/* Row action buttons */}
            <div className="flex items-center gap-0.5 shrink-0">
              {onMoveTask && !task.completed && (
                <div className="hidden sm:flex items-center opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                  {canMoveUp && (
                    <button
                      type="button"
                      onClick={() => onMoveTask(task.id, 'up')}
                      aria-label="Mover arriba"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-900/5 dark:hover:bg-white/10 cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {canMoveDown && (
                    <button
                      type="button"
                      onClick={() => onMoveTask(task.id, 'down')}
                      aria-label="Mover abajo"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-900/5 dark:hover:bg-white/10 cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              )}

              {task.quadrant === 'delegate' && !task.completed && (
                <a
                  href={buildWhatsAppUrl({
                    title: task.title,
                    notes: task.notes,
                    dueDate: task.dueDate,
                    dueTime: task.dueTime,
                    subtasks: task.subtasks,
                    delegatedTo: task.delegatedTo,
                    listName: taskList?.name,
                  })}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Enviar por WhatsApp"
                  title="Enviar tarea por WhatsApp"
                  className="p-1.5 rounded-lg text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                </a>
              )}

              <button
                type="button"
                onClick={() => setExpanded((v) => !v)}
                aria-label={expanded ? 'Contraer detalles' : 'Editar detalles'}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-900/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
              >
                {expanded ? (
                  <ChevronDown className="w-4 h-4" />
                ) : (
                  <ChevronRight className="w-4 h-4" />
                )}
              </button>

              <button
                type="button"
                onClick={() => onToggleStar(task.id)}
                aria-label={task.starred ? 'Quitar de destacadas' : 'Destacar tarea'}
                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                  task.starred
                    ? 'text-amber-500 hover:bg-amber-500/10'
                    : 'text-slate-400 opacity-70 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 hover:text-amber-500 hover:bg-slate-900/5 dark:hover:bg-white/10'
                }`}
              >
                <Star className={`w-4 h-4 ${task.starred ? 'fill-amber-500' : ''}`} />
              </button>
            </div>
          </div>

          {/* Indented subtasks visible directly like Google Tasks */}
          {task.subtasks.length > 0 && !expanded && (
            <div className="mt-2.5 pl-1 space-y-1.5">
              {task.subtasks.map((sub) => (
                <div key={sub.id} className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => onToggleSubtask(task.id, sub.id)}
                    aria-label={sub.completed ? 'Desmarcar subtarea' : 'Completar subtarea'}
                    className={`w-4 h-4 rounded-full border-[1.5px] flex items-center justify-center shrink-0 transition-all cursor-pointer ${
                      sub.completed
                        ? 'bg-blue-600 border-blue-600 text-white'
                        : 'border-slate-400 dark:border-slate-500 hover:border-blue-600'
                    }`}
                  >
                    {sub.completed && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                  </button>
                  <span
                    className={`text-sm break-words ${
                      sub.completed
                        ? 'line-through text-slate-400 dark:text-slate-500'
                        : 'text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {sub.title}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Expanded Google Tasks-style inline details panel */}
          {expanded && (
            <div className="mt-3 pt-3 border-t border-slate-200/70 dark:border-slate-700/70 space-y-3">
              <input
                type="text"
                value={task.title}
                onChange={(e) => onUpdateTask(task.id, {title: e.target.value})}
                placeholder="Título de la tarea"
                className="w-full px-3 py-2 rounded-xl text-sm font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />

              <textarea
                value={task.notes}
                onChange={(e) => onUpdateTask(task.id, {notes: e.target.value})}
                placeholder="Añadir detalles o notas..."
                rows={2}
                className="w-full px-3 py-2 rounded-xl text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              />

              {/* Date, time, reminder, and list controls */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-500 dark:text-slate-400">
                    Fecha límite
                  </label>
                  <div className="flex items-center gap-1">
                    <input
                      type="date"
                      value={task.dueDate || ''}
                      onChange={(e) =>
                        onUpdateTask(task.id, {dueDate: e.target.value || undefined})
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div className="flex items-center gap-1.5 pt-0.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => onUpdateTask(task.id, {dueDate: getTodayIso()})}
                      className="text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                    >
                      Hoy
                    </button>
                    <span className="text-slate-300 dark:text-slate-600">/</span>
                    <button
                      type="button"
                      onClick={() => onUpdateTask(task.id, {dueDate: getTomorrowIso()})}
                      className="text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                    >
                      Mañana
                    </button>
                    {task.dueDate && (
                      <>
                        <span className="text-slate-300 dark:text-slate-600">/</span>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateTask(task.id, {
                              dueDate: undefined,
                              dueTime: undefined,
                              reminderEnabled: false,
                            })
                          }
                          className="text-slate-500 hover:text-rose-600 cursor-pointer"
                        >
                          Quitar
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-500 dark:text-slate-400">
                    Hora y recordatorio
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="time"
                      value={task.dueTime || ''}
                      onChange={(e) => {
                        const val = e.target.value || undefined;
                        onUpdateTask(task.id, {
                          dueTime: val,
                          dueDate: val && !task.dueDate ? getTodayIso() : task.dueDate,
                          reminderEnabled: Boolean(val),
                        });
                      }}
                      className="flex-1 px-2.5 py-1.5 rounded-lg text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateTask(task.id, {
                          reminderEnabled: !task.reminderEnabled,
                          dueDate:
                            !task.reminderEnabled && !task.dueDate
                              ? getTodayIso()
                              : task.dueDate,
                        })
                      }
                      aria-label="Activar notificación"
                      className={`p-1.5 rounded-lg border text-xs transition-colors cursor-pointer ${
                        task.reminderEnabled
                          ? 'bg-amber-500/15 border-amber-400 text-amber-700 dark:text-amber-300'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-400'
                      }`}
                    >
                      <Bell className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-500 dark:text-slate-400">
                    Lista
                  </label>
                  <select
                    value={task.listId}
                    onChange={(e) => onUpdateTask(task.id, {listId: e.target.value})}
                    className="w-full px-2.5 py-1.5 rounded-lg text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {lists.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* 4 quick prioritization buttons + Delegation WhatsApp block */}
              <div className="space-y-2">
                <label className="block text-xs font-medium text-slate-500 dark:text-slate-400">
                  Casillero de priorización
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {QUADRANTS.map((qId) => {
                    const meta = QUADRANT_META[qId];
                    const active = task.quadrant === qId;
                    return (
                      <button
                        key={qId}
                        type="button"
                        onClick={() => onUpdateTask(task.id, {quadrant: qId})}
                        className={`flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                          active
                            ? `${meta.surfaceTint} ${meta.borderColor} ${meta.textColor} ring-1 ring-current`
                            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${meta.dotColor}`} />
                        <span>{meta.label}</span>
                      </button>
                    );
                  })}
                </div>

                {task.quadrant === 'delegate' && (
                  <DelegationPanel
                    compact
                    delegatedTo={task.delegatedTo || ''}
                    onChangeDelegatedTo={(val) =>
                      onUpdateTask(task.id, {delegatedTo: val})
                    }
                    taskInfo={{
                      title: task.title,
                      notes: task.notes,
                      dueDate: task.dueDate,
                      dueTime: task.dueTime,
                      subtasks: task.subtasks,
                      listName: taskList?.name,
                    }}
                  />
                )}
              </div>

              {/* Subtasks management inside expanded editor */}
              <div className="pt-1 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Subtareas ({completedSubCount}/{task.subtasks.length})
                  </span>
                  {!addingSubtask && (
                    <button
                      type="button"
                      onClick={() => setAddingSubtask(true)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Agregar subtarea</span>
                    </button>
                  )}
                </div>

                {task.subtasks.map((sub) => (
                  <div key={sub.id} className="flex items-center gap-2 pl-2">
                    <CornerDownRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <button
                      type="button"
                      onClick={() => onToggleSubtask(task.id, sub.id)}
                      className={`w-4 h-4 rounded-full border-[1.5px] flex items-center justify-center shrink-0 cursor-pointer ${
                        sub.completed
                          ? 'bg-blue-600 border-blue-600 text-white'
                          : 'border-slate-400 dark:border-slate-500'
                      }`}
                    >
                      {sub.completed && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                    </button>
                    <span
                      className={`flex-1 text-sm ${
                        sub.completed
                          ? 'line-through text-slate-400'
                          : 'text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {sub.title}
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeleteSubtask(task.id, sub.id)}
                      aria-label="Eliminar subtarea"
                      className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}

                {(addingSubtask || task.subtasks.length > 0) && (
                  <form onSubmit={handleSubtaskSubmit} className="flex items-center gap-2 pl-2">
                    <CornerDownRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <input
                      type="text"
                      value={newSubtaskTitle}
                      onChange={(e) => setNewSubtaskTitle(e.target.value)}
                      placeholder="Nueva subtarea..."
                      className="flex-1 px-2.5 py-1.5 rounded-lg text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <button
                      type="submit"
                      className="px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium hover:opacity-90 cursor-pointer"
                    >
                      Añadir
                    </button>
                  </form>
                )}
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => onDeleteTask(task.id)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Eliminar tarea</span>
                </button>
                <button
                  type="button"
                  onClick={() => setExpanded(false)}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700/60 transition-colors cursor-pointer"
                >
                  Listo
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
