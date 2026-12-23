import React, {useState} from 'react';
import {Bell, Plus, Star, X} from 'lucide-react';
import {QUADRANT_META} from '../data/presets';
import {EisenhowerQuadrant, TaskList} from '../types/tasks';
import {getTodayIso, getTomorrowIso} from '../utils/dates';
import {DelegationPanel} from './DelegationPanel';

const QUADRANTS: EisenhowerQuadrant[] = ['do', 'schedule', 'delegate', 'eliminate'];

interface NewTaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  lists: TaskList[];
  defaultListId: string;
  onCreateTask: (data: {
    title: string;
    notes: string;
    listId: string;
    dueDate?: string;
    dueTime?: string;
    reminderEnabled?: boolean;
    starred: boolean;
    quadrant: EisenhowerQuadrant;
    delegatedTo?: string;
    subtaskTitles: string[];
  }) => void;
}

export const NewTaskModal: React.FC<NewTaskModalProps> = ({
  isOpen,
  onClose,
  lists,
  defaultListId,
  onCreateTask,
}) => {
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [listId, setListId] = useState(defaultListId || lists[0]?.id || 'list-my-tasks');
  const [dueDate, setDueDate] = useState('');
  const [dueTime, setDueTime] = useState('');
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [starred, setStarred] = useState(false);
  const [quadrant, setQuadrant] = useState<EisenhowerQuadrant>('schedule');
  const [delegatedTo, setDelegatedTo] = useState('');
  const [subtaskDraft, setSubtaskDraft] = useState('');
  const [subtasks, setSubtasks] = useState<string[]>([]);

  if (!isOpen) return null;

  const todayIso = getTodayIso();
  const tomorrowIso = getTomorrowIso();
  const selectedListName = lists.find((l) => l.id === listId)?.name;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onCreateTask({
      title: title.trim(),
      notes: notes.trim(),
      listId: listId || lists[0]?.id || 'list-my-tasks',
      dueDate: dueDate || undefined,
      dueTime: dueTime || undefined,
      reminderEnabled: Boolean(dueTime && reminderEnabled),
      starred,
      quadrant,
      delegatedTo: quadrant === 'delegate' ? delegatedTo.trim() || undefined : undefined,
      subtaskTitles: subtasks,
    });
    setTitle('');
    setNotes('');
    setDueDate('');
    setDueTime('');
    setReminderEnabled(false);
    setStarred(false);
    setDelegatedTo('');
    setSubtasks([]);
    setSubtaskDraft('');
    onClose();
  };

  const handleAddSubtaskDraft = () => {
    const trimmed = subtaskDraft.trim();
    if (!trimmed) return;
    setSubtasks((prev) => [...prev, trimmed]);
    setSubtaskDraft('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            Nueva tarea
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="¿Qué quieres lograr?"
              autoFocus
              className="flex-1 px-3.5 py-2.5 rounded-xl text-sm font-medium bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              type="button"
              onClick={() => setStarred((v) => !v)}
              aria-label="Destacar"
              className={`p-2.5 rounded-xl border cursor-pointer ${
                starred
                  ? 'border-amber-400 bg-amber-500/10 text-amber-500'
                  : 'border-slate-200 dark:border-slate-700 text-slate-400 hover:text-amber-500'
              }`}
            >
              <Star className={`w-4 h-4 ${starred ? 'fill-amber-500' : ''}`} />
            </button>
          </div>

          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Notas o contexto adicional (opcional)..."
            rows={2}
            className="w-full px-3.5 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
          />

          <div className="space-y-3">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400">
                Casillero de priorización
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {QUADRANTS.map((qId) => {
                  const meta = QUADRANT_META[qId];
                  const active = quadrant === qId;
                  return (
                    <button
                      key={qId}
                      type="button"
                      onClick={() => setQuadrant(qId)}
                      className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                        active
                          ? `${meta.surfaceTint} ${meta.borderColor} ${meta.textColor} ring-1 ring-current`
                          : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700/70'
                      }`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${meta.dotColor}`} />
                      <span>{meta.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {quadrant === 'delegate' && (
              <DelegationPanel
                delegatedTo={delegatedTo}
                onChangeDelegatedTo={setDelegatedTo}
                taskInfo={{
                  title,
                  notes,
                  dueDate: dueDate || undefined,
                  dueTime: dueTime || undefined,
                  listName: selectedListName,
                  subtasks: subtasks.map((st) => ({title: st, completed: false})),
                }}
              />
            )}

            <div className="space-y-1">
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400">
                Lista
              </label>
              <select
                value={listId}
                onChange={(e) => setListId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200"
              >
                {lists.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400">
                Fecha
              </label>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setDueDate(dueDate === todayIso ? '' : todayIso)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs border cursor-pointer ${
                    dueDate === todayIso
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Hoy
                </button>
                <button
                  type="button"
                  onClick={() => setDueDate(dueDate === tomorrowIso ? '' : tomorrowIso)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs border cursor-pointer ${
                    dueDate === tomorrowIso
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Mañana
                </button>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="flex-1 min-w-0 px-2 py-1.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400">
                Hora y recordatorio
              </label>
              <div className="flex items-center gap-2">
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
                  className="flex-1 px-2.5 py-1.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200"
                />
                <button
                  type="button"
                  onClick={() => setReminderEnabled((v) => !v)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs border cursor-pointer ${
                    reminderEnabled
                      ? 'bg-amber-500/15 border-amber-400 text-amber-700 dark:text-amber-300'
                      : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500'
                  }`}
                >
                  <Bell className="w-3.5 h-3.5" />
                  <span>Avisar</span>
                </button>
              </div>
            </div>
          </div>

          {/* Subtasks builder */}
          <div className="space-y-2 pt-1">
            <label className="block text-xs font-medium text-slate-500 dark:text-slate-400">
              Subtareas ({subtasks.length})
            </label>
            {subtasks.map((st, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800/70 text-xs text-slate-700 dark:text-slate-200"
              >
                <span>{st}</span>
                <button
                  type="button"
                  onClick={() =>
                    setSubtasks((prev) => prev.filter((_, i) => i !== idx))
                  }
                  className="text-slate-400 hover:text-rose-600 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={subtaskDraft}
                onChange={(e) => setSubtaskDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddSubtaskDraft();
                  }
                }}
                placeholder="Añadir paso o subtarea..."
                className="flex-1 px-3 py-1.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200"
              />
              <button
                type="button"
                onClick={handleAddSubtaskDraft}
                className="px-2.5 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-medium hover:opacity-90 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={!title.trim()}
              className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white text-sm font-medium cursor-pointer"
            >
              Crear tarea
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
