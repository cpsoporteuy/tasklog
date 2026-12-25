import React, {useEffect, useMemo, useRef, useState} from 'react';
import {Check, FileText, Search, StickyNote, X} from 'lucide-react';
import {QUADRANT_META} from '../data/presets';
import {TaskItem, TaskList} from '../types/tasks';
import {formatDueDate} from '../utils/dates';

type SearchFilter = 'all' | 'with-notes' | 'pending';

interface SearchNotesModalProps {
  isOpen: boolean;
  onClose: () => void;
  tasks: TaskItem[];
  lists: TaskList[];
  dailyFocusNote: string;
  onSelectTask: (task: TaskItem) => void;
  onSelectDailyNote: () => void;
  onToggleComplete: (id: string) => void;
}

export const SearchNotesModal: React.FC<SearchNotesModalProps> = ({
  isOpen,
  onClose,
  tasks,
  lists,
  dailyFocusNote,
  onSelectTask,
  onSelectDailyNote,
  onToggleComplete,
}) => {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<SearchFilter>('all');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setQuery('');
    const timer = setTimeout(() => {
      inputRef.current?.focus();
    }, 30);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  const listById = useMemo(() => {
    const map = new Map<string, TaskList>();
    for (const l of lists) {
      map.set(l.id, l);
    }
    return map;
  }, [lists]);

  const normalizedQuery = query.trim().toLowerCase();

  const matchesDailyNote = useMemo(() => {
    const trimmedNote = dailyFocusNote.trim();
    if (!trimmedNote) return false;
    if (filter === 'pending') return false;
    if (!normalizedQuery) return true;
    return (
      trimmedNote.toLowerCase().includes(normalizedQuery) ||
      'nota rápida del día widgets'.includes(normalizedQuery)
    );
  }, [dailyFocusNote, filter, normalizedQuery]);

  const results = useMemo(() => {
    return tasks
      .filter((task) => {
        if (filter === 'with-notes' && !task.notes.trim()) return false;
        if (filter === 'pending' && task.completed) return false;
        if (!normalizedQuery) return true;

        const listName = listById.get(task.listId)?.name || '';
        const quadrantLabel = QUADRANT_META[task.quadrant]?.label || '';
        const haystack = [
          task.title,
          task.notes,
          task.delegatedTo || '',
          listName,
          quadrantLabel,
          ...task.subtasks.map((s) => s.title),
        ]
          .join(' ')
          .toLowerCase();

        return haystack.includes(normalizedQuery);
      })
      .sort((a, b) => {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        const aHasNotes = a.notes.trim().length > 0 ? 0 : 1;
        const bHasNotes = b.notes.trim().length > 0 ? 0 : 1;
        if (aHasNotes !== bHasNotes) return aHasNotes - bHasNotes;
        return b.updatedAt - a.updatedAt;
      });
  }, [tasks, filter, normalizedQuery, listById]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 backdrop-blur-sm px-3 pt-12 sm:pt-20 pb-6"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Buscar notas y tareas"
        className="w-full max-w-2xl rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[82vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top search input row */}
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-slate-200 dark:border-slate-800">
          <Search className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar nota, título, subtarea o persona..."
            className="flex-1 min-w-0 bg-transparent text-sm sm:text-[15px] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              aria-label="Limpiar búsqueda"
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar buscador"
            className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Cerrar
          </button>
        </div>

        {/* Filter bar */}
        <div className="flex items-center justify-between gap-3 px-4 py-2.5 border-b border-slate-200/70 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-950/40">
          <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg">
            {[
              {id: 'all' as SearchFilter, label: 'Todas'},
              {id: 'with-notes' as SearchFilter, label: 'Con notas'},
              {id: 'pending' as SearchFilter, label: 'Pendientes'},
            ].map((item) => {
              const active = filter === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setFilter(item.id)}
                  className={`px-3 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
          <span className="text-xs font-mono-num text-slate-500 dark:text-slate-400 whitespace-nowrap">
            {results.length + (matchesDailyNote ? 1 : 0)} resultados
          </span>
        </div>

        {/* Results list */}
        <div className="overflow-y-auto divide-y divide-slate-200/70 dark:divide-slate-800/80">
          {matchesDailyNote && (
            <button
              type="button"
              onClick={() => {
                onSelectDailyNote();
                onClose();
              }}
              className="w-full text-left px-4 py-3.5 hover:bg-blue-50/60 dark:hover:bg-blue-950/25 transition-colors flex items-start gap-3 cursor-pointer"
            >
              <div className="mt-0.5 w-6 h-6 rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                <StickyNote className="w-3.5 h-3.5" />
              </div>
              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-semibold text-slate-900 dark:text-slate-100 text-sm">
                    Nota rápida del día
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>Widgets</span>
                </div>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 line-clamp-2 whitespace-pre-wrap">
                  {dailyFocusNote.trim()}
                </p>
              </div>
            </button>
          )}

          {results.map((task) => {
            const list = listById.get(task.listId);
            const quadrantInfo = QUADRANT_META[task.quadrant];
            const dueInfo = formatDueDate(task.dueDate, task.dueTime);

            return (
              <div
                key={task.id}
                className="flex items-start gap-3 px-4 py-3 hover:bg-slate-900/[0.03] dark:hover:bg-white/[0.03] transition-colors"
              >
                <button
                  type="button"
                  onClick={() => onToggleComplete(task.id)}
                  aria-label={task.completed ? 'Marcar como pendiente' : 'Completar tarea'}
                  className={`mt-0.5 w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                    task.completed
                      ? 'bg-blue-600 border-blue-600 text-white'
                      : 'border-slate-400 dark:border-slate-500 hover:border-blue-600 dark:hover:border-blue-400'
                  }`}
                >
                  {task.completed && <Check className="w-3 h-3 stroke-[2.75]" />}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onSelectTask(task);
                    onClose();
                  }}
                  className="flex-1 min-w-0 text-left space-y-1 cursor-pointer focus:outline-none"
                >
                  <p
                    className={`text-sm font-medium leading-snug break-words ${
                      task.completed
                        ? 'line-through text-slate-400 dark:text-slate-500'
                        : 'text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {task.title}
                  </p>

                  {task.notes.trim() && (
                    <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 flex items-start gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                      <span className="min-w-0 break-words">{task.notes}</span>
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    {list && (
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{backgroundColor: list.color}}
                        />
                        <span>{list.name}</span>
                      </span>
                    )}
                    {list && <span aria-hidden="true">·</span>}
                    <span className={quadrantInfo.textColor}>
                      {quadrantInfo.label}
                      {task.quadrant === 'delegate' && task.delegatedTo?.trim()
                        ? ` a ${task.delegatedTo.trim()}`
                        : ''}
                    </span>
                    {dueInfo.label && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className={dueInfo.isOverdue && !task.completed ? 'text-rose-600 dark:text-rose-400 font-medium' : ''}>
                          {dueInfo.label}
                        </span>
                      </>
                    )}
                    {task.subtasks.length > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-num">
                          {task.subtasks.filter((s) => s.completed).length}/{task.subtasks.length} subtareas
                        </span>
                      </>
                    )}
                  </div>
                </button>
              </div>
            );
          })}

          {!matchesDailyNote && results.length === 0 && (
            <div className="px-6 py-12 text-center space-y-1.5">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Sin resultados
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {normalizedQuery
                  ? `No encontramos notas o tareas que coincidan con "${query.trim()}".`
                  : 'Todavía no hay notas ni tareas guardadas para mostrar.'}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
