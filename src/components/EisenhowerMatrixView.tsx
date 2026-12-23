import React, {useState} from 'react';
import {Check, GripVertical, MessageCircle, Plus, Star, User} from 'lucide-react';
import {QUADRANT_META} from '../data/presets';
import {EisenhowerQuadrant, TaskItem, TaskList} from '../types/tasks';
import {formatDueDate} from '../utils/dates';
import {buildWhatsAppUrl} from '../utils/whatsapp';

interface EisenhowerMatrixViewProps {
  tasks: TaskItem[];
  lists: TaskList[];
  onToggleComplete: (id: string) => void;
  onToggleStar: (id: string) => void;
  onChangeQuadrant: (id: string, quadrant: EisenhowerQuadrant) => void;
  onUpdateTask: (id: string, patch: Partial<TaskItem>) => void;
  onQuickAddInQuadrant: (title: string, quadrant: EisenhowerQuadrant, listId: string) => void;
}

const QUADRANTS: EisenhowerQuadrant[] = ['do', 'schedule', 'delegate', 'eliminate'];

export const EisenhowerMatrixView: React.FC<EisenhowerMatrixViewProps> = ({
  tasks,
  lists,
  onToggleComplete,
  onToggleStar,
  onChangeQuadrant,
  onUpdateTask,
  onQuickAddInQuadrant,
}) => {
  const [filterListId, setFilterListId] = useState<string>('all');
  const [showCompleted, setShowCompleted] = useState(false);
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<EisenhowerQuadrant | null>(null);
  const [drafts, setDrafts] = useState<Record<EisenhowerQuadrant, string>>({
    do: '',
    schedule: '',
    delegate: '',
    eliminate: '',
  });

  const visibleTasks = tasks.filter((t) => {
    if (filterListId !== 'all' && t.listId !== filterListId) return false;
    if (!showCompleted && t.completed) return false;
    return true;
  });

  const handleDrop = (quadrant: EisenhowerQuadrant) => {
    if (draggedTaskId) {
      onChangeQuadrant(draggedTaskId, quadrant);
    }
    setDraggedTaskId(null);
    setDropTarget(null);
  };

  const handleQuickAdd = (e: React.FormEvent, quadrant: EisenhowerQuadrant) => {
    e.preventDefault();
    const title = drafts[quadrant].trim();
    if (!title) return;
    const targetList = filterListId !== 'all' ? filterListId : lists[0]?.id || 'list-my-tasks';
    onQuickAddInQuadrant(title, quadrant, targetList);
    setDrafts((prev) => ({...prev, [quadrant]: ''}));
  };

  return (
    <div className="max-w-6xl mx-auto w-full space-y-4">
      {/* Header bar */}
      <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800/90 bg-white/88 dark:bg-slate-900/88 backdrop-blur-xl px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Matriz de Eisenhower
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Arrastra tareas entre cuadrantes o cambia su prioridad para enfocar tu energía.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={filterListId}
            onChange={(e) => setFilterListId(e.target.value)}
            aria-label="Filtrar por lista"
            className="px-3 py-1.5 rounded-xl text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 focus:outline-none cursor-pointer"
          >
            <option value="all">Todas las listas</option>
            {lists.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setShowCompleted((v) => !v)}
            className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
              showCompleted
                ? 'bg-blue-600 text-white border-blue-600'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
            }`}
          >
            {showCompleted ? 'Ocultar completadas' : 'Ver completadas'}
          </button>
        </div>
      </div>

      {/* 2x2 Quadrant Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {QUADRANTS.map((qId) => {
          const meta = QUADRANT_META[qId];
          const qTasks = visibleTasks
            .filter((t) => t.quadrant === qId)
            .sort((a, b) => Number(a.completed) - Number(b.completed) || a.order - b.order);
          const isOver = dropTarget === qId;

          return (
            <section
              key={qId}
              onDragOver={(e) => {
                e.preventDefault();
                if (dropTarget !== qId) setDropTarget(qId);
              }}
              onDragLeave={() => {
                if (dropTarget === qId) setDropTarget(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                handleDrop(qId);
              }}
              className={`rounded-2xl border backdrop-blur-xl transition-all flex flex-col min-h-[300px] shadow-sm ${
                isOver
                  ? 'border-blue-500 ring-2 ring-blue-500/30 bg-blue-50/90 dark:bg-slate-900/95'
                  : 'border-slate-200/80 dark:border-slate-800/90 bg-white/88 dark:bg-slate-900/88'
              }`}
            >
              {/* Quadrant Header */}
              <div className={`px-4 py-3.5 border-b border-slate-200/70 dark:border-slate-800/80 rounded-t-2xl ${meta.surfaceTint}`}>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${meta.dotColor}`} />
                    <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {meta.label}
                    </h2>
                    <span className="text-xs text-slate-500 dark:text-slate-400 hidden sm:inline">
                      · {meta.shortLabel}
                    </span>
                  </div>
                  <span className="text-xs font-mono-num font-medium text-slate-600 dark:text-slate-300">
                    {qTasks.filter((t) => !t.completed).length}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {meta.description}
                </p>
              </div>

              {/* Tasks list inside quadrant */}
              <div className="flex-1 divide-y divide-slate-200/60 dark:divide-slate-800/70 max-h-[360px] overflow-y-auto">
                {qTasks.length > 0 ? (
                  qTasks.map((task) => {
                    const listObj = lists.find((l) => l.id === task.listId);
                    const dueInfo = formatDueDate(task.dueDate, task.dueTime);

                    return (
                      <div
                        key={task.id}
                        draggable
                        onDragStart={() => setDraggedTaskId(task.id)}
                        onDragEnd={() => {
                          setDraggedTaskId(null);
                          setDropTarget(null);
                        }}
                        className="group px-3.5 py-2.5 flex items-start gap-2.5 hover:bg-slate-900/[0.025] dark:hover:bg-white/[0.025] transition-colors"
                      >
                        <span
                          className="mt-1 text-slate-300 dark:text-slate-600 group-hover:text-slate-400 cursor-grab active:cursor-grabbing hidden sm:inline"
                          title="Arrastrar a otro cuadrante"
                        >
                          <GripVertical className="w-4 h-4" />
                        </span>

                        <button
                          type="button"
                          onClick={() => onToggleComplete(task.id)}
                          aria-label={task.completed ? 'Desmarcar' : 'Completar'}
                          className={`mt-0.5 w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all cursor-pointer ${
                            task.completed
                              ? 'bg-blue-600 border-blue-600 text-white'
                              : 'border-slate-400 dark:border-slate-500 hover:border-blue-600'
                          }`}
                        >
                          {task.completed && <Check className="w-3 h-3 stroke-[2.75]" />}
                        </button>

                        <div className="flex-1 min-w-0">
                          <p
                            className={`text-sm leading-snug break-words ${
                              task.completed
                                ? 'line-through text-slate-400 dark:text-slate-500'
                                : 'text-slate-900 dark:text-slate-100 font-medium'
                            }`}
                          >
                            {task.title}
                          </p>
                          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-slate-500 dark:text-slate-400">
                            {listObj && <span>{listObj.name}</span>}
                            {dueInfo.label && (
                              <>
                                {listObj && <span aria-hidden="true">·</span>}
                                <span
                                  className={`font-mono-num ${
                                    dueInfo.isOverdue && !task.completed
                                      ? 'text-rose-600 dark:text-rose-400 font-medium'
                                      : ''
                                  }`}
                                >
                                  {dueInfo.label}
                                </span>
                              </>
                            )}
                          </div>

                          {/* Delegated recipient + WhatsApp send right inside Delegar quadrant */}
                          {qId === 'delegate' && !task.completed && (
                            <div className="mt-2 flex flex-wrap items-center gap-1.5">
                              <div className="flex items-center gap-1.5 flex-1 min-w-[140px] px-2 py-1 rounded-lg bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/70">
                                <User className="w-3 h-3 text-amber-700 dark:text-amber-400 shrink-0" />
                                <input
                                  type="text"
                                  value={task.delegatedTo || ''}
                                  onChange={(e) =>
                                    onUpdateTask(task.id, {delegatedTo: e.target.value})
                                  }
                                  placeholder="¿A quién delegar?"
                                  aria-label={`Delegar "${task.title}" a`}
                                  className="w-full bg-transparent text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
                                />
                              </div>

                              <a
                                href={buildWhatsAppUrl({
                                  title: task.title,
                                  notes: task.notes,
                                  dueDate: task.dueDate,
                                  dueTime: task.dueTime,
                                  subtasks: task.subtasks,
                                  delegatedTo: task.delegatedTo,
                                  listName: listObj?.name,
                                })}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0"
                              >
                                <MessageCircle className="w-3 h-3 shrink-0" />
                                <span>WhatsApp</span>
                              </a>
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => onToggleStar(task.id)}
                            aria-label="Destacar"
                            className={`p-1 rounded-md cursor-pointer ${
                              task.starred
                                ? 'text-amber-500'
                                : 'text-slate-300 dark:text-slate-600 hover:text-amber-500'
                            }`}
                          >
                            <Star className={`w-3.5 h-3.5 ${task.starred ? 'fill-amber-500' : ''}`} />
                          </button>

                          <select
                            value={task.quadrant}
                            onChange={(e) =>
                              onChangeQuadrant(task.id, e.target.value as EisenhowerQuadrant)
                            }
                            aria-label="Mover a cuadrante"
                            className="px-1.5 py-1 rounded-md text-[11px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 cursor-pointer"
                          >
                            <option value="do">Hacer</option>
                            <option value="schedule">Planificar</option>
                            <option value="delegate">Delegar</option>
                            <option value="eliminate">Posponer</option>
                          </select>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="px-4 py-10 text-center text-xs text-slate-400 dark:text-slate-500">
                    Sin tareas en este cuadrante. Arrastra una aquí o agrega una nueva abajo.
                  </div>
                )}
              </div>

              {/* Quick add in quadrant */}
              <form
                onSubmit={(e) => handleQuickAdd(e, qId)}
                className="p-2.5 border-t border-slate-200/70 dark:border-slate-800/80 flex items-center gap-2"
              >
                <Plus className="w-4 h-4 text-slate-400 shrink-0 ml-1" />
                <input
                  type="text"
                  value={drafts[qId]}
                  onChange={(e) => setDrafts((prev) => ({...prev, [qId]: e.target.value}))}
                  placeholder={`Añadir en "${meta.label}"...`}
                  className="flex-1 bg-transparent text-xs sm:text-sm text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none py-1"
                />
                {drafts[qId].trim() && (
                  <button
                    type="submit"
                    className="px-2.5 py-1 rounded-lg bg-blue-600 text-white text-xs font-medium hover:bg-blue-700 cursor-pointer"
                  >
                    Añadir
                  </button>
                )}
              </form>
            </section>
          );
        })}
      </div>
    </div>
  );
};
