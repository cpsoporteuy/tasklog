import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  BellRing,
  Check,
  Clock,
  Inbox,
  LayoutGrid,
  Menu,
  Plus,
  Search,
  Settings,
  Sparkles,
  WifiOff,
  X,
} from 'lucide-react';
import {EisenhowerMatrixView} from './components/EisenhowerMatrixView';
import {NewTaskModal} from './components/NewTaskModal';
import {SearchNotesModal} from './components/SearchNotesModal';
import {SettingsModal} from './components/SettingsModal';
import {Sidebar} from './components/Sidebar';
import {TaskListView} from './components/TaskListView';
import {WidgetsHomeView} from './components/WidgetsHomeView';
import {BACKGROUND_PRESETS, createInitialData} from './data/presets';
import {useOnlineStatus} from './hooks/useOnlineStatus';
import {
  ActiveView,
  AppDataPayload,
  AppSettings,
  BackupSnapshot,
  EisenhowerQuadrant,
  InAppNotification,
  TaskItem,
  TaskList,
  WidgetConfig,
} from './types/tasks';
import {getTodayIso} from './utils/dates';
import {playGentleChime, sendBrowserNotification} from './utils/notifications';
import {
  FileSystemFileHandleLike,
  createBackupSnapshot,
  downloadBackupFile,
  listBackupSnapshots,
  loadAppData,
  pickDeviceBackupFile,
  saveAppData,
  writeToDeviceBackupFile,
} from './utils/storage';

export default function App() {
  const [data, setData] = useState<AppDataPayload>(() => createInitialData());
  const [hydrated, setHydrated] = useState(false);

  const [activeView, setActiveView] = useState<ActiveView>('tasks');
  const [selectedListId, setSelectedListId] = useState<string | 'all' | 'today'>('list-my-tasks');
  const [isStandaloneWidget, setIsStandaloneWidget] = useState(false);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [newTaskModalOpen, setNewTaskModalOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const [focusedTaskId, setFocusedTaskId] = useState<string | null>(null);

  const [snapshots, setSnapshots] = useState<BackupSnapshot[]>([]);
  const [linkedFileHandle, setLinkedFileHandle] = useState<FileSystemFileHandleLike | null>(null);
  const [activeAlerts, setActiveAlerts] = useState<InAppNotification[]>([]);

  const isOnline = useOnlineStatus();
  const dirtySinceSnapshotRef = useRef(false);
  const latestDataRef = useRef(data);
  latestDataRef.current = data;

  // Initialize from IndexedDB + URL params
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const viewParam = params.get('view');
    const actionParam = params.get('action');
    const widgetParam = params.get('widget');

    if (viewParam === 'matrix' || viewParam === 'widgets' || viewParam === 'tasks') {
      setActiveView(viewParam);
    }
    if (widgetParam === 'true') {
      setIsStandaloneWidget(true);
      setActiveView('widgets');
    }
    if (actionParam === 'new') {
      setNewTaskModalOpen(true);
    }

    (async () => {
      const saved = await loadAppData();
      if (saved && Array.isArray(saved.lists) && Array.isArray(saved.tasks)) {
        setData(saved);
        if (saved.lists.length > 0) {
          setSelectedListId(saved.lists[0].id);
        }
      } else {
        const initial = createInitialData();
        setData(initial);
        await saveAppData(initial);
        await createBackupSnapshot(initial, 'auto');
      }
      const existingSnaps = await listBackupSnapshots();
      setSnapshots(existingSnaps);
      setHydrated(true);
    })();
  }, []);

  // Global Cmd/Ctrl+K shortcut for "Buscar nota"
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchModalOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Clear temporary search highlight after row auto-expands
  useEffect(() => {
    if (!focusedTaskId) return;
    const timer = setTimeout(() => setFocusedTaskId(null), 3200);
    return () => clearTimeout(timer);
  }, [focusedTaskId]);

  // Sync Tailwind .dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (data.settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', data.settings.theme === 'dark' ? '#090d16' : '#1a73e8');
    }
  }, [data.settings.theme]);

  // Persist primary state on change
  useEffect(() => {
    if (!hydrated) return;
    dirtySinceSnapshotRef.current = true;
    const timer = setTimeout(() => {
      saveAppData(data);
      if (linkedFileHandle && data.settings.autoBackupEnabled) {
        writeToDeviceBackupFile(linkedFileHandle, data);
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [data, hydrated, linkedFileHandle]);

  // Periodic automatic local snapshot engine (every 90s if changes occurred)
  useEffect(() => {
    if (!hydrated || !data.settings.autoBackupEnabled) return;
    const interval = setInterval(async () => {
      if (!dirtySinceSnapshotRef.current) return;
      dirtySinceSnapshotRef.current = false;
      const current = latestDataRef.current;
      const snap = await createBackupSnapshot(current, 'auto');
      setSnapshots((prev) => [snap, ...prev].slice(0, 12));
      setData((prev) => ({
        ...prev,
        settings: {...prev.settings, lastBackupAt: snap.createdAt},
      }));
    }, 90000);
    return () => clearInterval(interval);
  }, [hydrated, data.settings.autoBackupEnabled]);

  // Active Reminder Scheduler (every 15 seconds)
  useEffect(() => {
    if (!hydrated || !data.settings.notificationsEnabled) return;

    const checkReminders = () => {
      const now = Date.now();
      const todayStr = getTodayIso();
      const current = latestDataRef.current;
      const triggeredIds: string[] = [];

      for (const task of current.tasks) {
        if (task.completed || !task.reminderEnabled || !task.dueDate || !task.dueTime) {
          continue;
        }
        if (task.notifiedAt) continue;

        if (task.dueDate <= todayStr) {
          const [y, m, d] = task.dueDate.split('-').map(Number);
          const [hh, mm] = task.dueTime.split(':').map(Number);
          const scheduledMs = new Date(y, (m || 1) - 1, d || 1, hh || 0, mm || 0, 0).getTime();

          // Trigger if within scheduled time and not older than 24h
          if (now >= scheduledMs && now - scheduledMs < 86400000) {
            triggeredIds.push(task.id);
            const listName =
              current.lists.find((l) => l.id === task.listId)?.name || 'TaskLog';

            if (current.settings.soundEnabled) {
              playGentleChime();
            }
            sendBrowserNotification(
              `Recordatorio: ${task.title}`,
              `${listName} · ${task.dueTime}`,
              `task-${task.id}`
            );

            setActiveAlerts((prev) => [
              ...prev,
              {
                id: `alert-${task.id}-${now}`,
                taskId: task.id,
                title: task.title,
                body: listName,
                timeLabel: task.dueTime || '',
              },
            ]);
          }
        }
      }

      if (triggeredIds.length > 0) {
        setData((prev) => ({
          ...prev,
          tasks: prev.tasks.map((t) =>
            triggeredIds.includes(t.id) ? {...t, notifiedAt: now} : t
          ),
        }));
      }
    };

    checkReminders();
    const timer = setInterval(checkReminders, 15000);
    return () => clearInterval(timer);
  }, [hydrated, data.settings.notificationsEnabled]);

  // Task & List Handlers
  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setData((prev) => ({
      ...prev,
      settings: {...prev.settings, ...patch},
    }));
  }, []);

  const handleCreateList = useCallback((name: string, color: string) => {
    const newList: TaskList = {
      id: `list-${Date.now()}`,
      name,
      color,
      order: latestDataRef.current.lists.length,
      createdAt: Date.now(),
    };
    setData((prev) => ({
      ...prev,
      lists: [...prev.lists, newList],
    }));
    setSelectedListId(newList.id);
    setActiveView('tasks');
  }, []);

  const handleRenameList = useCallback((id: string, name: string) => {
    setData((prev) => ({
      ...prev,
      lists: prev.lists.map((l) => (l.id === id ? {...l, name} : l)),
    }));
  }, []);

  const handleDeleteList = useCallback((id: string) => {
    setData((prev) => {
      if (prev.lists.length <= 1) return prev;
      const remaining = prev.lists.filter((l) => l.id !== id);
      const fallbackId = remaining[0].id;
      return {
        ...prev,
        lists: remaining,
        tasks: prev.tasks.filter((t) => t.listId !== id),
        widgets: prev.widgets.map((w) =>
          w.listId === id ? {...w, listId: fallbackId} : w
        ),
      };
    });
    setSelectedListId((prevSelected) =>
      prevSelected === id ? 'all' : prevSelected
    );
  }, []);

  const handleAddTask = useCallback(
    (input: {
      title: string;
      notes: string;
      listId: string;
      dueDate?: string;
      dueTime?: string;
      reminderEnabled?: boolean;
      starred: boolean;
      quadrant: EisenhowerQuadrant;
      delegatedTo?: string;
      subtaskTitles?: string[];
    }) => {
      const now = Date.now();
      const newTask: TaskItem = {
        id: `task-${now}-${Math.random().toString(36).slice(2, 6)}`,
        listId: input.listId,
        title: input.title,
        notes: input.notes,
        completed: false,
        starred: input.starred,
        dueDate: input.dueDate,
        dueTime: input.dueTime,
        reminderEnabled: input.reminderEnabled,
        quadrant: input.quadrant,
        delegatedTo: input.delegatedTo,
        subtasks: (input.subtaskTitles || []).map((st, idx) => ({
          id: `sub-${now}-${idx}`,
          title: st,
          completed: false,
          createdAt: now,
        })),
        order: 0,
        createdAt: now,
        updatedAt: now,
      };
      setData((prev) => ({
        ...prev,
        tasks: [
          newTask,
          ...prev.tasks.map((t) => ({...t, order: t.order + 1})),
        ],
      }));
    },
    []
  );

  const handleToggleComplete = useCallback((id: string) => {
    const now = Date.now();
    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === id
          ? {
              ...t,
              completed: !t.completed,
              completedAt: !t.completed ? now : undefined,
              updatedAt: now,
            }
          : t
      ),
    }));
  }, []);

  const handleToggleStar = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === id ? {...t, starred: !t.starred, updatedAt: Date.now()} : t
      ),
    }));
  }, []);

  const handleUpdateTask = useCallback((id: string, patch: Partial<TaskItem>) => {
    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => {
        if (t.id !== id) return t;
        const resetNotify =
          patch.dueDate !== undefined ||
          patch.dueTime !== undefined ||
          patch.reminderEnabled !== undefined;
        return {
          ...t,
          ...patch,
          notifiedAt: resetNotify ? undefined : t.notifiedAt,
          updatedAt: Date.now(),
        };
      }),
    }));
  }, []);

  const handleDeleteTask = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== id),
    }));
  }, []);

  const handleClearCompleted = useCallback((ids: string[]) => {
    const idSet = new Set(ids);
    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => !idSet.has(t.id)),
    }));
  }, []);

  const handleAddSubtask = useCallback((taskId: string, title: string) => {
    const now = Date.now();
    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              subtasks: [
                ...t.subtasks,
                {
                  id: `sub-${now}-${Math.random().toString(36).slice(2, 5)}`,
                  title,
                  completed: false,
                  createdAt: now,
                },
              ],
              updatedAt: now,
            }
          : t
      ),
    }));
  }, []);

  const handleToggleSubtask = useCallback((taskId: string, subtaskId: string) => {
    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              subtasks: t.subtasks.map((s) =>
                s.id === subtaskId ? {...s, completed: !s.completed} : s
              ),
              updatedAt: Date.now(),
            }
          : t
      ),
    }));
  }, []);

  const handleDeleteSubtask = useCallback((taskId: string, subtaskId: string) => {
    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              subtasks: t.subtasks.filter((s) => s.id !== subtaskId),
              updatedAt: Date.now(),
            }
          : t
      ),
    }));
  }, []);

  const handleMoveTask = useCallback((id: string, direction: 'up' | 'down') => {
    setData((prev) => {
      const sorted = [...prev.tasks].sort((a, b) => a.order - b.order);
      const idx = sorted.findIndex((t) => t.id === id);
      if (idx === -1) return prev;
      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= sorted.length) return prev;

      const temp = sorted[idx];
      sorted[idx] = sorted[targetIdx];
      sorted[targetIdx] = temp;

      const reindexed = sorted.map((t, i) => ({...t, order: i}));
      return {...prev, tasks: reindexed};
    });
  }, []);

  const handleUpdateWidget = useCallback((id: string, patch: Partial<WidgetConfig>) => {
    setData((prev) => ({
      ...prev,
      widgets: prev.widgets.map((w) => (w.id === id ? {...w, ...patch} : w)),
    }));
  }, []);

  const handleMoveWidget = useCallback((id: string, direction: 'up' | 'down') => {
    setData((prev) => {
      const sorted = [...prev.widgets].sort((a, b) => a.order - b.order);
      const idx = sorted.findIndex((w) => w.id === id);
      if (idx === -1) return prev;
      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= sorted.length) return prev;
      const temp = sorted[idx];
      sorted[idx] = sorted[targetIdx];
      sorted[targetIdx] = temp;
      return {
        ...prev,
        widgets: sorted.map((w, i) => ({...w, order: i})),
      };
    });
  }, []);

  const handleManualSnapshot = async () => {
    const snap = await createBackupSnapshot(data, 'manual');
    setSnapshots((prev) => [snap, ...prev].slice(0, 12));
    updateSettings({lastBackupAt: snap.createdAt});
  };

  const handleRestoreSnapshot = async (snapshot: BackupSnapshot) => {
    setData(snapshot.payload);
    await saveAppData(snapshot.payload);
  };

  const handleImportJson = async (payload: AppDataPayload) => {
    setData(payload);
    await saveAppData(payload);
    const snap = await createBackupSnapshot(payload, 'manual');
    setSnapshots((prev) => [snap, ...prev].slice(0, 12));
  };

  const handleLinkDeviceFile = async () => {
    const handle = await pickDeviceBackupFile();
    if (handle) {
      setLinkedFileHandle(handle);
      await writeToDeviceBackupFile(handle, data);
    }
  };

  const handleSnoozeAlert = (alert: InAppNotification) => {
    const target = new Date(Date.now() + 15 * 60000);
    const hh = String(target.getHours()).padStart(2, '0');
    const mm = String(target.getMinutes()).padStart(2, '0');
    const y = target.getFullYear();
    const m = String(target.getMonth() + 1).padStart(2, '0');
    const d = String(target.getDate()).padStart(2, '0');
    handleUpdateTask(alert.taskId, {
      dueDate: `${y}-${m}-${d}`,
      dueTime: `${hh}:${mm}`,
      reminderEnabled: true,
    });
    setActiveAlerts((prev) => prev.filter((a) => a.id !== alert.id));
  };

  // Resolve current background
  const backgroundLayer = useMemo(() => {
    if (
      data.settings.backgroundId === 'custom-image' &&
      data.settings.customBackgroundDataUrl
    ) {
      return {
        type: 'image' as const,
        url: data.settings.customBackgroundDataUrl,
      };
    }
    const preset =
      BACKGROUND_PRESETS.find((b) => b.id === data.settings.backgroundId) ||
      BACKGROUND_PRESETS[0];
    if (preset.type === 'image') {
      return {type: 'image' as const, url: preset.value};
    }
    const cssVal =
      data.settings.theme === 'dark' && preset.darkValue
        ? preset.darkValue
        : preset.value;
    return {type: 'css' as const, value: cssVal};
  }, [
    data.settings.backgroundId,
    data.settings.customBackgroundDataUrl,
    data.settings.theme,
  ]);

  const activeListObj = data.lists.find((l) => l.id === selectedListId);
  const taskViewMode: 'all' | 'today' | 'list' =
    selectedListId === 'all'
      ? 'all'
      : selectedListId === 'today'
        ? 'today'
        : 'list';

  const todayIso = getTodayIso();

  return (
    <div className="relative min-h-screen flex flex-col text-slate-900 dark:text-slate-100 overflow-x-hidden">
      {/* Dynamic Background Layer */}
      <div className="fixed inset-0 -z-20 pointer-events-none overflow-hidden">
        {backgroundLayer.type === 'image' ? (
          <img
            src={backgroundLayer.url}
            alt="Fondo de pantalla"
            referrerPolicy="no-referrer"
            className={`w-full h-full object-cover transition-all duration-500 ${
              data.settings.backgroundBlur ? 'scale-105 blur-[3px]' : ''
            }`}
          />
        ) : (
          <div
            className="w-full h-full transition-colors duration-300"
            style={{background: backgroundLayer.value}}
          />
        )}
        {/* Measured contrast scrim so foreground remains legible across all wallpapers */}
        <div
          className={`absolute inset-0 transition-colors duration-300 ${
            backgroundLayer.type === 'image'
              ? 'bg-slate-950/15 dark:bg-slate-950/55'
              : ''
          }`}
        />
      </div>

      {/* Compact Top Header: App icon + name on left, Buscar button on right */}
      {!isStandaloneWidget && (
        <header className="w-full bg-white/80 dark:bg-slate-950/80 backdrop-blur-xl border-b border-slate-200/70 dark:border-slate-800/80">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-12 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5 shrink-0">
              <img
                src="/icon.svg"
                alt="TaskLog"
                referrerPolicy="no-referrer"
                className="w-7 h-7 rounded-lg shrink-0"
              />
              <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0">
                TaskLog
              </span>
            </div>
            <button
              type="button"
              onClick={() => setSearchModalOpen(true)}
              aria-label="Buscar"
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-900/5 dark:hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Search className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
              <span>Buscar</span>
            </button>
          </div>
        </header>
      )}

      {/* Main Workspace Container */}
      <div className="flex-1 flex max-w-[1440px] w-full mx-auto">
        {!isStandaloneWidget && (
          <Sidebar
            isOpenMobile={mobileMenuOpen}
            onCloseMobile={() => setMobileMenuOpen(false)}
            activeView={activeView}
            selectedListId={selectedListId}
            onSelectList={setSelectedListId}
            onSelectView={setActiveView}
            lists={data.lists}
            tasks={data.tasks}
            onCreateList={handleCreateList}
            onRenameList={handleRenameList}
            onDeleteList={handleDeleteList}
            todayIso={todayIso}
          />
        )}

        <main className="flex-1 min-w-0 px-3 pt-3 sm:px-6 sm:pt-5 lg:p-6 pb-32">

          {activeView === 'tasks' && (
            <TaskListView
              mode={taskViewMode}
              activeList={activeListObj}
              lists={data.lists}
              tasks={data.tasks}
              glassOpacity={data.settings.glassOpacity}
              focusedTaskId={focusedTaskId}
              onAddTask={handleAddTask}
              onToggleComplete={handleToggleComplete}
              onToggleStar={handleToggleStar}
              onUpdateTask={handleUpdateTask}
              onDeleteTask={handleDeleteTask}
              onClearCompleted={handleClearCompleted}
              onAddSubtask={handleAddSubtask}
              onToggleSubtask={handleToggleSubtask}
              onDeleteSubtask={handleDeleteSubtask}
              onMoveTask={handleMoveTask}
            />
          )}

          {activeView === 'matrix' && (
            <EisenhowerMatrixView
              tasks={data.tasks}
              lists={data.lists}
              onToggleComplete={handleToggleComplete}
              onToggleStar={handleToggleStar}
              onChangeQuadrant={(id, quadrant) =>
                handleUpdateTask(id, {quadrant})
              }
              onUpdateTask={handleUpdateTask}
              onQuickAddInQuadrant={(title, quadrant, listId) =>
                handleAddTask({
                  title,
                  notes: '',
                  listId,
                  starred: false,
                  quadrant,
                })
              }
            />
          )}

          {activeView === 'widgets' && (
            <WidgetsHomeView
              widgets={data.widgets}
              tasks={data.tasks}
              lists={data.lists}
              dailyFocusNote={data.settings.dailyFocusNote}
              onUpdateDailyFocusNote={(dailyFocusNote) =>
                updateSettings({dailyFocusNote})
              }
              onUpdateWidget={handleUpdateWidget}
              onMoveWidget={handleMoveWidget}
              onToggleComplete={handleToggleComplete}
              onToggleStar={handleToggleStar}
              onQuickAddTask={(title, listId) =>
                handleAddTask({
                  title,
                  notes: '',
                  listId,
                  starred: false,
                  quadrant: 'schedule',
                })
              }
              onOpenStandaloneWidget={() => setIsStandaloneWidget(true)}
              isStandaloneMode={isStandaloneWidget}
              onExitStandaloneWidget={() => setIsStandaloneWidget(false)}
            />
          )}
        </main>
      </div>

      {/* Unified Bottom Bar: Menú, Listas, Matriz, Widgets & Configuración */}
      {!isStandaloneWidget && (
        <nav
          aria-label="Navegación inferior"
          className="fixed bottom-0 left-0 right-0 z-30 h-14 bg-white/90 dark:bg-slate-950/90 backdrop-blur-xl border-t border-slate-200/80 dark:border-slate-800"
        >
          <div className="max-w-[1440px] mx-auto h-full grid grid-cols-5 lg:grid-cols-4 items-center">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Abrir menú de listas"
              className="lg:hidden flex flex-col items-center justify-center h-full gap-0.5 text-[10px] font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              <Menu className="w-5 h-5" />
              <span>Menú</span>
            </button>

            {[
              {id: 'tasks' as ActiveView, label: 'Listas', Icon: Inbox},
              {id: 'matrix' as ActiveView, label: 'Matriz', Icon: LayoutGrid},
              {id: 'widgets' as ActiveView, label: 'Widgets', Icon: Sparkles},
            ].map(({id, label, Icon}) => {
              const active = activeView === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setActiveView(id);
                    setMobileMenuOpen(false);
                  }}
                  className={`flex flex-col lg:flex-row items-center justify-center h-full gap-0.5 lg:gap-2 text-[10px] lg:text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'text-blue-600 dark:text-blue-400 font-semibold'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  <Icon className="w-5 h-5 lg:w-4 lg:h-4" />
                  <span>{label}</span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setSettingsModalOpen(true)}
              aria-label="Abrir configuración"
              className="flex flex-col lg:flex-row items-center justify-center h-full gap-0.5 lg:gap-2 text-[10px] lg:text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              <Settings className="w-5 h-5 lg:w-4 lg:h-4" />
              <span>Config.</span>
            </button>
          </div>
        </nav>
      )}

      {/* Active In-App Reminder Toasts */}
      {activeAlerts.length > 0 && (
        <div className="fixed top-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)]">
          {activeAlerts.map((alert) => (
            <div
              key={alert.id}
              className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl p-4 space-y-2.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                    <BellRing className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {alert.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {alert.body} · {alert.timeLabel}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setActiveAlerts((prev) => prev.filter((a) => a.id !== alert.id))
                  }
                  aria-label="Cerrar aviso"
                  className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex items-center gap-2 justify-end">
                <button
                  type="button"
                  onClick={() => handleSnoozeAlert(alert)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:opacity-90 cursor-pointer"
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>15 min</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleToggleComplete(alert.taskId);
                    setActiveAlerts((prev) => prev.filter((a) => a.id !== alert.id));
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-medium hover:bg-blue-700 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Completar</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Offline indicator */}
      {!isOnline && (
        <div className="fixed bottom-[72px] left-4 z-40 flex items-center gap-2 rounded-xl bg-amber-600 text-white px-3 py-2 text-xs font-medium shadow-lg">
          <WifiOff className="w-3.5 h-3.5 shrink-0" />
          <span>Sin conexión · Respaldo local activo</span>
        </div>
      )}

      {/* Bottom-right Floating Action Button for Nueva tarea (above bottom bar) */}
      <button
        type="button"
        onClick={() => setNewTaskModalOpen(true)}
        aria-label="Nueva tarea"
        className="fixed bottom-[72px] right-4 sm:right-6 z-40 inline-flex items-center gap-2 h-12 px-4.5 rounded-2xl bg-blue-600 hover:bg-blue-700 active:scale-[0.97] text-white text-sm font-semibold shadow-lg shadow-blue-600/25 transition-all cursor-pointer"
      >
        <Plus className="w-5 h-5 shrink-0" />
        <span>Nueva tarea</span>
      </button>

      {/* Modals */}
      <NewTaskModal
        isOpen={newTaskModalOpen}
        onClose={() => setNewTaskModalOpen(false)}
        lists={data.lists}
        defaultListId={
          activeListObj?.id || data.lists[0]?.id || 'list-my-tasks'
        }
        onCreateTask={handleAddTask}
      />

      <SearchNotesModal
        isOpen={searchModalOpen}
        onClose={() => setSearchModalOpen(false)}
        tasks={data.tasks}
        lists={data.lists}
        dailyFocusNote={data.settings.dailyFocusNote}
        onSelectTask={(task) => {
          setSelectedListId(task.listId);
          setActiveView('tasks');
          setFocusedTaskId(task.id);
        }}
        onSelectDailyNote={() => setActiveView('widgets')}
        onToggleComplete={handleToggleComplete}
      />

      <SettingsModal
        isOpen={settingsModalOpen}
        onClose={() => setSettingsModalOpen(false)}
        settings={data.settings}
        onUpdateSettings={updateSettings}
        tasks={data.tasks}
        snapshots={snapshots}
        onCreateManualSnapshot={handleManualSnapshot}
        onRestoreSnapshot={handleRestoreSnapshot}
        onExportJson={() => downloadBackupFile(data)}
        onImportJson={handleImportJson}
        linkedFileHandle={linkedFileHandle}
        onLinkDeviceFile={handleLinkDeviceFile}
        onOpenWidgetsView={() => setActiveView('widgets')}
      />
    </div>
  );
}
