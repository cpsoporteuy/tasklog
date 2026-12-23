import React, {useState} from 'react';
import {
  Check,
  Inbox,
  LayoutGrid,
  ListTodo,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {LIST_COLORS} from '../data/presets';
import {ActiveView, TaskItem, TaskList} from '../types/tasks';

interface SidebarProps {
  isOpenMobile: boolean;
  onCloseMobile: () => void;
  activeView: ActiveView;
  selectedListId: string | 'all' | 'today';
  onSelectList: (listId: string | 'all' | 'today') => void;
  onSelectView: (view: ActiveView) => void;
  lists: TaskList[];
  tasks: TaskItem[];
  onCreateList: (name: string, color: string) => void;
  onRenameList: (id: string, name: string) => void;
  onDeleteList: (id: string) => void;
  todayIso: string;
}

export const Sidebar: React.FC<SidebarProps> = ({
  isOpenMobile,
  onCloseMobile,
  activeView,
  selectedListId,
  onSelectList,
  onSelectView,
  lists,
  tasks,
  onCreateList,
  onRenameList,
  onDeleteList,
  todayIso,
}) => {
  const [creatingList, setCreatingList] = useState(false);
  const [newListName, setNewListName] = useState('');
  const [newListColor, setNewListColor] = useState(LIST_COLORS[0]);
  const [editingListId, setEditingListId] = useState<string | null>(null);
  const [editingListName, setEditingListName] = useState('');

  const pendingTasks = tasks.filter((t) => !t.completed);
  const todayCount = pendingTasks.filter((t) => t.dueDate === todayIso).length;

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newListName.trim();
    if (!trimmed) return;
    onCreateList(trimmed, newListColor);
    setNewListName('');
    setCreatingList(false);
  };

  const handleRenameSubmit = (e: React.FormEvent, listId: string) => {
    e.preventDefault();
    const trimmed = editingListName.trim();
    if (trimmed) {
      onRenameList(listId, trimmed);
    }
    setEditingListId(null);
  };

  const content = (
    <div className="flex flex-col h-full justify-between p-4 gap-6">
      <div className="space-y-6 overflow-y-auto pr-1">
        {/* Quick filters */}
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => {
              onSelectView('tasks');
              onSelectList('all');
              onCloseMobile();
            }}
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
              activeView === 'tasks' && selectedListId === 'all'
                ? 'bg-blue-600/12 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300'
                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-900/5 dark:hover:bg-white/5'
            }`}
          >
            <span className="flex items-center gap-3 min-w-0">
              <Inbox className="w-4 h-4 shrink-0" />
              <span className="truncate">Todas las tareas</span>
            </span>
            <span className="text-xs font-mono-num text-slate-500 dark:text-slate-400">
              {pendingTasks.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              onSelectView('tasks');
              onSelectList('today');
              onCloseMobile();
            }}
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
              activeView === 'tasks' && selectedListId === 'today'
                ? 'bg-blue-600/12 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300'
                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-900/5 dark:hover:bg-white/5'
            }`}
          >
            <span className="flex items-center gap-3 min-w-0">
              <ListTodo className="w-4 h-4 shrink-0" />
              <span className="truncate">Para hoy</span>
            </span>
            <span className="text-xs font-mono-num text-slate-500 dark:text-slate-400">
              {todayCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              onSelectView('matrix');
              onCloseMobile();
            }}
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
              activeView === 'matrix'
                ? 'bg-blue-600/12 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300'
                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-900/5 dark:hover:bg-white/5'
            }`}
          >
            <span className="flex items-center gap-3 min-w-0">
              <LayoutGrid className="w-4 h-4 shrink-0" />
              <span className="truncate">Matriz Eisenhower</span>
            </span>
          </button>
        </div>

        {/* Custom Lists */}
        <div className="pt-4 border-t border-slate-200/75 dark:border-slate-800/80">
          <div className="flex items-center justify-between px-3 mb-2">
            <h2 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Mis listas
            </h2>
            <button
              type="button"
              onClick={() => setCreatingList((v) => !v)}
              aria-label="Crear nueva lista"
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-900/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          {creatingList && (
            <form
              onSubmit={handleCreateSubmit}
              className="mb-3 p-3 rounded-xl bg-slate-100/80 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2.5"
            >
              <input
                type="text"
                value={newListName}
                onChange={(e) => setNewListName(e.target.value)}
                placeholder="Nombre de la lista"
                autoFocus
                className="w-full px-2.5 py-1.5 rounded-lg text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  {LIST_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setNewListColor(c)}
                      aria-label={`Color ${c}`}
                      className={`w-4 h-4 rounded-full transition-transform cursor-pointer ${
                        newListColor === c ? 'scale-125 ring-2 ring-offset-1 ring-slate-400' : ''
                      }`}
                      style={{backgroundColor: c}}
                    />
                  ))}
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setCreatingList(false)}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="submit"
                    className="px-2.5 py-1 rounded-lg bg-blue-600 text-white text-xs font-medium hover:bg-blue-700 cursor-pointer"
                  >
                    Crear
                  </button>
                </div>
              </div>
            </form>
          )}

          <div className="space-y-1">
            {lists.map((list) => {
              const count = pendingTasks.filter((t) => t.listId === list.id).length;
              const isSelected = activeView === 'tasks' && selectedListId === list.id;

              if (editingListId === list.id) {
                return (
                  <form
                    key={list.id}
                    onSubmit={(e) => handleRenameSubmit(e, list.id)}
                    className="flex items-center gap-1.5 px-2 py-1.5"
                  >
                    <input
                      type="text"
                      value={editingListName}
                      onChange={(e) => setEditingListName(e.target.value)}
                      autoFocus
                      className="flex-1 min-w-0 px-2 py-1 rounded-lg text-sm bg-white dark:bg-slate-900 border border-blue-500 text-slate-900 dark:text-slate-100 focus:outline-none"
                    />
                    <button
                      type="submit"
                      aria-label="Guardar nombre"
                      className="p-1.5 rounded-lg bg-blue-600 text-white cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                  </form>
                );
              }

              return (
                <div
                  key={list.id}
                  className={`group flex items-center justify-between px-3 py-2 rounded-xl text-sm transition-colors ${
                    isSelected
                      ? 'bg-blue-600/12 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300 font-medium'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-900/5 dark:hover:bg-white/5'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onSelectView('tasks');
                      onSelectList(list.id);
                      onCloseMobile();
                    }}
                    className="flex-1 flex items-center gap-3 min-w-0 text-left cursor-pointer"
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{backgroundColor: list.color}}
                    />
                    <span className="truncate">{list.name}</span>
                  </button>

                  <div className="flex items-center gap-1 shrink-0">
                    <div className="hidden group-hover:flex items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingListId(list.id);
                          setEditingListName(list.name);
                        }}
                        aria-label={`Renombrar ${list.name}`}
                        className="p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      {lists.length > 1 && (
                        <button
                          type="button"
                          onClick={() => onDeleteList(list.id)}
                          aria-label={`Eliminar ${list.name}`}
                          className="p-1 rounded-md text-slate-400 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <span className="text-xs font-mono-num text-slate-500 dark:text-slate-400 pl-1">
                      {count}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop rail */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-slate-200/70 dark:border-slate-800/80 bg-white/75 dark:bg-slate-950/75 backdrop-blur-xl">
        {content}
      </aside>

      {/* Mobile slide-over drawer */}
      {isOpenMobile && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          onClick={onCloseMobile}
        >
          <div className="fixed inset-0 bg-black/50 backdrop-blur-xs" />
          <aside
            className="relative w-72 max-w-[85vw] h-full bg-white dark:bg-slate-950 border-r border-slate-200 dark:border-slate-800 shadow-2xl z-10"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 pt-4 pb-2 border-b border-slate-100 dark:border-slate-800">
              <span className="font-display font-bold text-base text-slate-900 dark:text-slate-100">
                Menú de tareas
              </span>
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Cerrar menú"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="h-[calc(100%-56px)]">{content}</div>
          </aside>
        </div>
      )}
    </>
  );
};
