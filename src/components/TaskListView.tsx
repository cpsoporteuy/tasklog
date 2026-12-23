import React, {useMemo, useState} from 'react';
import {
  ArrowUpDown,
  Bell,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Plus,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import {EisenhowerQuadrant, SortMode, TaskItem, TaskList} from '../types/tasks';
import {getTodayIso, getTomorrowIso} from '../utils/dates';
import {DelegationPanel} from './DelegationPanel';
import {TaskItemRow} from './TaskItemRow';

interface TaskListViewProps {
  mode: 'all' | 'today' | 'list';
  activeList?: TaskList;
  lists: TaskList[];
  tasks: TaskItem[];
  glassOpacity: number;
  onAddTask: (data: {
    title: string;
    notes: string;
    listId: string;
    dueDate?: string;
    dueTime?: string;
    reminderEnabled?: boolean;
    starred: boolean;
    quadrant: EisenhowerQuadrant;
    delegatedTo?: string;
  }) => void;
  onToggleComplete: (id: string) => void;
  onToggleStar: (id: string) => void;
  onUpdateTask: (id: string, patch: Partial<TaskItem>) => void;
  onDeleteTask: (id: string) => void;
  onClearCompleted: (taskIds: string[]) => void;
  onAddSubtask: (taskId: string, title: string) => void;
  onToggleSubtask: (taskId: string, subtaskId: string) => void;
  onDeleteSubtask: (taskId: string, subtaskId: string) => void;
  onMoveTask: (id: string, direction: 'up' | 'down') => void;
}

const QUADRANT_SORT_RANK: Record<EisenhowerQuadrant, number> = {
  do: 0,
  schedule: 1,
  delegate: 2,
  eliminate: 3,
};

export const TaskListView: React.FC<TaskListViewProps> = ({
  mode,
  activeList,
  lists,
  tasks,
  glassOpacity,
  onAddTask,
  onToggleComplete,
  onToggleStar,
  onUpdateTask,
  onDeleteTask,
  onClearCompleted,
  onAddSubtask,
  onToggleSubtask,
  onDeleteSubtask,
  onMoveTask,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortMode, setSortMode] = useState<SortMode>('manual');
  const [showCompleted, setShowCompleted] = useState(false);

  // Google Tasks inline quick-add state
  const [composerOpen, setComposerOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [dueDate, setDueDate] = useState<string>(mode === 'today' ? getTodayIso() : '');
  const [dueTime, setDueTime] = useState('');
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [starred, setStarred] = useState(false);
  const [quadrant, setQuadrant] = useState<EisenhowerQuadrant>('schedule');
  const [delegatedTo, setDelegatedTo] = useState('');
  const [targetListId, setTargetListId] = useState<string>(
    activeList?.id || lists[0]?.id || 'list-my-tasks'
  );

  const todayIso = getTodayIso();

  const viewTitle =
    mode === 'today'
      ? 'Para hoy'
      : mode === 'all'
        ? 'Todas las tareas'
        : activeList?.name || 'Mis tareas';

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tasks.filter((task) => {
      if (mode === 'today' && task.dueDate !== todayIso) return false;
      if (mode === 'list' && activeList && task.listId !== activeList.id) return false;
      if (q) {
        const hay = `${task.title} ${task.notes} ${task.subtasks.map((s) => s.title).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [tasks, mode, activeList, todayIso, searchQuery]);

  const sortTasks = (list: TaskItem[]) => {
    const copy = [...list];
    if (sortMode === 'manual') {
      return copy.sort((a, b) => a.order - b.order);
    }
    if (sortMode === 'dueDate') {
      return copy.sort((a, b) => {
        if (!a.dueDate && !b.dueDate) return a.order - b.order;
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        const cmp = a.dueDate.localeCompare(b.dueDate);
        if (cmp !== 0) return cmp;
        return (a.dueTime || '99:99').localeCompare(b.dueTime || '99:99');
      });
    }
    if (sortMode === 'starred') {
      return copy.sort((a, b) => Number(b.starred) - Number(a.starred) || a.order - b.order);
    }
    return copy.sort(
      (a, b) => QUADRANT_SORT_RANK[a.quadrant] - QUADRANT_SORT_RANK[b.quadrant] || a.order - b.order
    );
  };

  const pendingTasks = sortTasks(filteredTasks.filter((t) => !t.completed));
  const completedTasks = filteredTasks
    .filter((t) => t.completed)
    .sort((a, b) => (b.completedAt || 0) - (a.completedAt || 0));

  const handleQuickCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    onAddTask({
      title: trimmed,
      notes: notes.trim(),
      listId: mode === 'list' && activeList ? activeList.id : targetListId || lists[0]?.id,
      dueDate: dueDate || (mode === 'today' ? todayIso : undefined),
      dueTime: dueTime || undefined,
      reminderEnabled: Boolean(dueTime && reminderEnabled),
      starred,
      quadrant,
      delegatedTo: quadrant === 'delegate' ? delegatedTo.trim() || undefined : undefined,
    });
    setTitle('');
    setNotes('');
    setDueTime('');
    setReminderEnabled(false);
    setStarred(false);
    setDelegatedTo('');
    setComposerOpen(false);
  };

  const alpha = Math.max(0.7, Math.min(0.97, glassOpacity / 100));

  return (
    <div className="max-w-3xl mx-auto w-full space-y-4">
      {/* Main Google Tasks-inspired sheet */}
      <div
        className="rounded-2xl border border-slate-200/80 dark:border-slate-800/90 shadow-sm backdrop-blur-xl overflow-hidden transition-colors"
        style={{
          backgroundColor: `rgba(var(--sheet-rgb), ${alpha})`,
        }}
      >
        <div>
          {/* Header & Workspace Toolbar */}
          <div className="px-5 pt-5 pb-4 border-b border-slate-200/70 dark:border-slate-800/80 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                {mode === 'list' && activeList && (
                  <span
                    className="w-3 h-3 rounded-full shrink-0"
                    style={{backgroundColor: activeList.color}}
                  />
                )}
                <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 truncate">
                  {viewTitle}
                </h1>
                <span className="text-xs font-mono-num text-slate-500 dark:text-slate-400">
                  {pendingTasks.length} pendientes
                </span>
              </div>
            </div>

            {/* Search + Sort bar */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar tareas o notas..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl text-sm bg-slate-100/80 dark:bg-slate-800/75 border border-transparent focus:border-blue-500 focus:bg-white dark:focus:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none transition-colors"
                />
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <select
                  value={sortMode}
                  onChange={(e) => setSortMode(e.target.value as SortMode)}
                  aria-label="Ordenar tareas"
                  className="px-3 py-2 rounded-xl text-xs font-medium bg-slate-100/80 dark:bg-slate-800/75 text-slate-700 dark:text-slate-200 border border-transparent focus:border-blue-500 focus:outline-none cursor-pointer"
                >
                  <option value="manual">Mi orden</option>
                  <option value="dueDate">Fecha límite</option>
                  <option value="quadrant">Prioridad Eisenhower</option>
                  <option value="starred">Destacadas primero</option>
                </select>
              </div>
            </div>
          </div>

          {/* Inline Google Tasks-style "Agregar una tarea" */}
          <div className="border-b border-slate-200/70 dark:border-slate-800/80">
            {!composerOpen ? (
              <button
                type="button"
                onClick={() => {
                  setTargetListId(activeList?.id || lists[0]?.id || 'list-my-tasks');
                  setDueDate(mode === 'today' ? todayIso : '');
                  setComposerOpen(true);
                }}
                className="w-full flex items-center gap-3 px-4 py-3.5 text-left text-sm font-medium text-blue-600 dark:text-blue-400 hover:bg-blue-600/[0.04] transition-colors cursor-pointer"
              >
                <Plus className="w-5 h-5 shrink-0" />
                <span>Agregar una tarea</span>
              </button>
            ) : (
              <form onSubmit={handleQuickCreate} className="p-4 bg-blue-50/40 dark:bg-blue-950/20 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-[22px] h-[22px] rounded-full border-2 border-blue-500/60 shrink-0" />
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="¿Qué necesitas hacer?"
                    autoFocus
                    className="flex-1 bg-transparent text-[15px] font-medium text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setStarred((v) => !v)}
                    aria-label="Destacar tarea"
                    className={`p-1.5 rounded-lg cursor-pointer ${
                      starred ? 'text-amber-500' : 'text-slate-400 hover:text-amber-500'
                    }`}
                  >
                    <Star className={`w-4 h-4 ${starred ? 'fill-amber-500' : ''}`} />
                  </button>
                </div>

                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Detalles o subtareas luego..."
                  className="w-full pl-8 bg-transparent text-xs text-slate-600 dark:text-slate-300 placeholder:text-slate-400 focus:outline-none"
                />

                <div className="pl-8 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setDueDate(dueDate === todayIso ? '' : todayIso)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                      dueDate === todayIso
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    Hoy
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const tmr = getTomorrowIso();
                      setDueDate(dueDate === tmr ? '' : tmr);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                      dueDate === getTomorrowIso()
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    Mañana
                  </button>

                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    aria-label="Fecha límite"
                    className="px-2 py-1 rounded-lg text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
                  />

                  <input
                    type="time"
                    value={dueTime}
                    onChange={(e) => {
                      setDueTime(e.target.value);
                      if (e.target.value) {
                        setReminderEnabled(true);
                        if (!dueDate) setDueDate(todayIso);
                      }
                    }}
                    aria-label="Hora recordatorio"
                    className="px-2 py-1 rounded-lg text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
                  />

                  {dueTime && (
                    <button
                      type="button"
                      onClick={() => setReminderEnabled((v) => !v)}
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs border cursor-pointer ${
                        reminderEnabled
                          ? 'bg-amber-500/15 border-amber-400 text-amber-700 dark:text-amber-300'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-500'
                      }`}
                    >
                      <Bell className="w-3 h-3" />
                      <span>Avisar</span>
                    </button>
                  )}

                  <select
                    value={quadrant}
                    onChange={(e) => setQuadrant(e.target.value as EisenhowerQuadrant)}
                    aria-label="Prioridad"
                    className="px-2 py-1 rounded-lg text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
                  >
                    <option value="do">Hacer</option>
                    <option value="schedule">Planificar</option>
                    <option value="delegate">Delegar</option>
                    <option value="eliminate">Posponer</option>
                  </select>

                  {mode !== 'list' && (
                    <select
                      value={targetListId}
                      onChange={(e) => setTargetListId(e.target.value)}
                      aria-label="Lista de destino"
                      className="px-2 py-1 rounded-lg text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
                    >
                      {lists.map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.name}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                {quadrant === 'delegate' && (
                  <div className="pl-8">
                    <DelegationPanel
                      compact
                      delegatedTo={delegatedTo}
                      onChangeDelegatedTo={setDelegatedTo}
                      taskInfo={{
                        title,
                        notes,
                        dueDate: dueDate || undefined,
                        dueTime: dueTime || undefined,
                        listName:
                          mode === 'list' && activeList
                            ? activeList.name
                            : lists.find((l) => l.id === targetListId)?.name,
                      }}
                    />
                  </div>
                )}

                <div className="pl-8 flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setComposerOpen(false)}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={!title.trim()}
                    className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white text-xs font-medium transition-colors cursor-pointer"
                  >
                    Guardar tarea
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Pending Tasks */}
          {pendingTasks.length > 0 ? (
            <div>
              {pendingTasks.map((task, idx) => (
                <TaskItemRow
                  key={task.id}
                  task={task}
                  lists={lists}
                  showListName={mode !== 'list'}
                  canMoveUp={sortMode === 'manual' && idx > 0}
                  canMoveDown={sortMode === 'manual' && idx < pendingTasks.length - 1}
                  onToggleComplete={onToggleComplete}
                  onToggleStar={onToggleStar}
                  onUpdateTask={onUpdateTask}
                  onDeleteTask={onDeleteTask}
                  onAddSubtask={onAddSubtask}
                  onToggleSubtask={onToggleSubtask}
                  onDeleteSubtask={onDeleteSubtask}
                  onMoveTask={sortMode === 'manual' ? onMoveTask : undefined}
                />
              ))}
            </div>
          ) : (
            <div className="px-6 py-14 text-center space-y-3">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-blue-600/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <p className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  {searchQuery
                    ? 'No hay coincidencias'
                    : 'Todo despejado por aquí'}
                </p>
                <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                  {searchQuery
                    ? 'Prueba con otro término o limpia el buscador para ver tus tareas.'
                    : 'Agrega tu primera tarea arriba para organizarla por fecha, subtareas o prioridad.'}
                </p>
              </div>
              {!searchQuery && !composerOpen && (
                <button
                  type="button"
                  onClick={() => setComposerOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Agregar tarea</span>
                </button>
              )}
            </div>
          )}

          {/* Collapsible Completed Section (Google Tasks signature) */}
          {completedTasks.length > 0 && (
            <div className="border-t border-slate-200/80 dark:border-slate-800">
              <div className="flex items-center justify-between px-4 py-3 bg-slate-50/70 dark:bg-slate-950/40">
                <button
                  type="button"
                  onClick={() => setShowCompleted((v) => !v)}
                  className="flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
                >
                  {showCompleted ? (
                    <ChevronDown className="w-4 h-4" />
                  ) : (
                    <ChevronRight className="w-4 h-4" />
                  )}
                  <span>Completadas</span>
                  <span className="font-mono-num text-xs text-slate-400">
                    ({completedTasks.length})
                  </span>
                </button>

                {showCompleted && (
                  <button
                    type="button"
                    onClick={() => onClearCompleted(completedTasks.map((t) => t.id))}
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Limpiar completadas</span>
                  </button>
                )}
              </div>

              {showCompleted && (
                <div>
                  {completedTasks.map((task) => (
                    <TaskItemRow
                      key={task.id}
                      task={task}
                      lists={lists}
                      showListName={mode !== 'list'}
                      onToggleComplete={onToggleComplete}
                      onToggleStar={onToggleStar}
                      onUpdateTask={onUpdateTask}
                      onDeleteTask={onDeleteTask}
                      onAddSubtask={onAddSubtask}
                      onToggleSubtask={onToggleSubtask}
                      onDeleteSubtask={onDeleteSubtask}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
