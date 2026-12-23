import React, {useRef, useState} from 'react';
import {
  Bell,
  BellRing,
  Check,
  Download,
  FileJson,
  FolderSync,
  HardDrive,
  Image as ImageIcon,
  LayoutGrid,
  Moon,
  RotateCcw,
  Save,
  Settings,
  Sun,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {BACKGROUND_PRESETS} from '../data/presets';
import {
  AppDataPayload,
  AppSettings,
  BackupSnapshot,
  TaskItem,
} from '../types/tasks';
import {
  formatDueDate,
  formatRelativeTime,
  formatSnapshotDate,
} from '../utils/dates';
import {
  NotificationPermissionState,
  getNotificationPermission,
  playGentleChime,
  requestNotificationPermission,
  sendBrowserNotification,
} from '../utils/notifications';
import {
  FileSystemFileHandleLike,
  supportsFileSystemBackup,
} from '../utils/storage';
import {PWAInstallButton} from './PWAInstallButton';

export type SettingsTab = 'appearance' | 'notifications' | 'backup' | 'widgets';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: SettingsTab;
  settings: AppSettings;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  tasks: TaskItem[];
  snapshots: BackupSnapshot[];
  onCreateManualSnapshot: () => Promise<void>;
  onRestoreSnapshot: (snapshot: BackupSnapshot) => Promise<void>;
  onExportJson: () => void;
  onImportJson: (payload: AppDataPayload) => Promise<void>;
  linkedFileHandle: FileSystemFileHandleLike | null;
  onLinkDeviceFile: () => Promise<void>;
  onOpenWidgetsView: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  initialTab = 'appearance',
  settings,
  onUpdateSettings,
  tasks,
  snapshots,
  onCreateManualSnapshot,
  onRestoreSnapshot,
  onExportJson,
  onImportJson,
  linkedFileHandle,
  onLinkDeviceFile,
  onOpenWidgetsView,
}) => {
  const [activeTab, setActiveTab] = useState<SettingsTab>(initialTab);
  const [perm, setPerm] = useState<NotificationPermissionState>(() =>
    getNotificationPermission()
  );
  const [testSent, setTestSent] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const bgFileInputRef = useRef<HTMLInputElement>(null);
  const backupFileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const showTempStatus = (msg: string) => {
    setErrorMessage(null);
    setStatusMessage(msg);
    setTimeout(() => setStatusMessage(null), 3500);
  };

  const handleUploadImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxW = 1920;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
          onUpdateSettings({
            backgroundId: 'custom-image',
            customBackgroundDataUrl: dataUrl,
          });
        }
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const parsed = JSON.parse(reader.result as string) as AppDataPayload;
        if (!Array.isArray(parsed.tasks) || !Array.isArray(parsed.lists)) {
          throw new Error('Formato inválido');
        }
        await onImportJson(parsed);
        showTempStatus('Respaldo importado y restaurado correctamente.');
      } catch {
        setErrorMessage('El archivo seleccionado no es un respaldo válido de TaskLog.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleRequestPerm = async () => {
    const next = await requestNotificationPermission();
    setPerm(next);
    if (next === 'granted') {
      onUpdateSettings({notificationsEnabled: true});
    }
  };

  const handleTestNotification = async () => {
    if (settings.soundEnabled) playGentleChime();
    await sendBrowserNotification(
      'Recordatorio de TaskLog',
      'Las notificaciones están activas y funcionando en tu dispositivo.',
      'test-notif'
    );
    setTestSent(true);
    setTimeout(() => setTestSent(false), 3000);
  };

  const scheduledTasks = tasks
    .filter((t) => !t.completed && t.reminderEnabled && t.dueDate)
    .sort((a, b) => (a.dueDate || '').localeCompare(b.dueDate || ''));

  const tabs: {id: SettingsTab; label: string; Icon: React.ComponentType<{className?: string}>}[] = [
    {id: 'appearance', label: 'Apariencia y fondos', Icon: ImageIcon},
    {id: 'notifications', label: 'Notificaciones', Icon: Bell},
    {id: 'backup', label: 'Respaldo local', Icon: HardDrive},
    {id: 'widgets', label: 'Inicio y app', Icon: LayoutGrid},
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[88vh] flex flex-col rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <Settings className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                Configuración de TaskLog
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Tema oscuro, fondos, recordatorios, respaldo automático y widgets.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar configuración"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body with Sidebar Tabs (Desktop) / Horizontal Tabs (Mobile) */}
        <div className="flex-1 flex flex-col md:flex-row min-h-0">
          <nav
            aria-label="Secciones de configuración"
            className="flex md:flex-col gap-1 p-3 md:w-56 shrink-0 border-b md:border-b-0 md:border-r border-slate-200 dark:border-slate-800 overflow-x-auto bg-slate-50/70 dark:bg-slate-950/40"
          >
            {tabs.map(({id, label, Icon}) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>

          {/* Active Tab Content */}
          <div className="flex-1 p-6 overflow-y-auto space-y-6">
            {activeTab === 'appearance' && (
              <>
                {/* Dark / Light Theme Switch */}
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    {settings.theme === 'dark' ? (
                      <Moon className="w-5 h-5 text-blue-400 shrink-0" />
                    ) : (
                      <Sun className="w-5 h-5 text-amber-500 shrink-0" />
                    )}
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        Tema de la interfaz
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {settings.theme === 'dark'
                          ? 'Modo oscuro activo para descanso visual.'
                          : 'Modo claro activo con alto contraste.'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-200/80 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shrink-0">
                    <button
                      type="button"
                      onClick={() => onUpdateSettings({theme: 'light'})}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                        settings.theme === 'light'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      Claro
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateSettings({theme: 'dark'})}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                        settings.theme === 'dark'
                          ? 'bg-slate-800 text-white shadow-xs'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      Oscuro
                    </button>
                  </div>
                </div>

                {/* Background Gallery */}
                <div className="space-y-3">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      Fondo de pantalla
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Elige un paisaje, un gradiente o sube una foto de tu dispositivo.
                    </p>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {BACKGROUND_PRESETS.map((preset) => {
                      const selected = settings.backgroundId === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => onUpdateSettings({backgroundId: preset.id})}
                          className={`group relative rounded-2xl overflow-hidden border text-left transition-all cursor-pointer ${
                            selected
                              ? 'border-blue-600 ring-2 ring-blue-600/30'
                              : 'border-slate-200 dark:border-slate-700 hover:border-slate-400'
                          }`}
                        >
                          <div className="aspect-video w-full relative overflow-hidden bg-slate-100 dark:bg-slate-800">
                            {preset.type === 'image' && preset.thumbnail ? (
                              <img
                                src={preset.thumbnail}
                                alt={preset.name}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                              />
                            ) : (
                              <div
                                className="w-full h-full"
                                style={{
                                  background:
                                    settings.theme === 'dark' && preset.darkValue
                                      ? preset.darkValue
                                      : preset.value,
                                }}
                              />
                            )}
                            {selected && (
                              <span className="absolute top-2 right-2 w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center shadow">
                                <Check className="w-3.5 h-3.5" />
                              </span>
                            )}
                          </div>
                          <div className="px-3 py-2 bg-white dark:bg-slate-900">
                            <p className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                              {preset.name}
                            </p>
                          </div>
                        </button>
                      );
                    })}

                    <button
                      type="button"
                      onClick={() => bgFileInputRef.current?.click()}
                      className={`group relative rounded-2xl overflow-hidden border text-left transition-all cursor-pointer ${
                        settings.backgroundId === 'custom-image'
                          ? 'border-blue-600 ring-2 ring-blue-600/30'
                          : 'border-dashed border-slate-300 dark:border-slate-700 hover:border-blue-500'
                      }`}
                    >
                      <div className="aspect-video w-full relative overflow-hidden bg-slate-50 dark:bg-slate-800/60 flex flex-col items-center justify-center gap-1.5">
                        {settings.customBackgroundDataUrl ? (
                          <>
                            <img
                              src={settings.customBackgroundDataUrl}
                              alt="Fondo personalizado"
                              className="w-full h-full object-cover"
                            />
                            <span className="absolute inset-0 bg-black/35 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs font-medium gap-1">
                              <Upload className="w-3.5 h-3.5" />
                              <span>Cambiar</span>
                            </span>
                          </>
                        ) : (
                          <>
                            <ImageIcon className="w-5 h-5 text-slate-400" />
                            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                              Subir imagen
                            </span>
                          </>
                        )}
                        {settings.backgroundId === 'custom-image' && (
                          <span className="absolute top-2 right-2 w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center shadow">
                            <Check className="w-3.5 h-3.5" />
                          </span>
                        )}
                      </div>
                      <div className="px-3 py-2 bg-white dark:bg-slate-900">
                        <p className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                          Imagen propia
                        </p>
                      </div>
                    </button>
                    <input
                      ref={bgFileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleUploadImage}
                      className="hidden"
                    />
                  </div>
                </div>

                {/* Glass & Readability Controls */}
                <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-4">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                        Opacidad de tarjetas
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Ajusta cuánta transparencia dejan ver las listas sobre el fondo.
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <input
                        type="range"
                        min={72}
                        max={96}
                        value={settings.glassOpacity}
                        onChange={(e) =>
                          onUpdateSettings({glassOpacity: Number(e.target.value)})
                        }
                        className="w-28 accent-blue-600 cursor-pointer"
                      />
                      <span className="text-xs font-mono-num w-9 text-right text-slate-600 dark:text-slate-300">
                        {settings.glassOpacity}%
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                        Desenfoque sutil del fondo
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Suaviza detalles del paisaje para mantener la lectura nítida.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateSettings({backgroundBlur: !settings.backgroundBlur})
                      }
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                        settings.backgroundBlur
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {settings.backgroundBlur ? 'Activado' : 'Desactivado'}
                    </button>
                  </div>
                </div>
              </>
            )}

            {activeTab === 'notifications' && (
              <div className="space-y-5">
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 flex items-center justify-between gap-4">
                  <div className="space-y-0.5">
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      Notificaciones del sistema
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {perm === 'granted'
                        ? 'Permiso concedido. Verás avisos incluso en segundo plano.'
                        : perm === 'denied'
                          ? 'Permiso bloqueado en el navegador. Actívalo desde la barra de dirección.'
                          : perm === 'unsupported'
                            ? 'Este navegador usará avisos integrados dentro de la app.'
                            : 'Autoriza las notificaciones para recibir alertas en tu dispositivo.'}
                    </p>
                  </div>

                  {perm === 'default' && (
                    <button
                      type="button"
                      onClick={handleRequestPerm}
                      className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium shrink-0 cursor-pointer"
                    >
                      Permitir avisos
                    </button>
                  )}
                  {perm === 'granted' && (
                    <button
                      type="button"
                      onClick={handleTestNotification}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600/12 text-emerald-700 dark:text-emerald-400 text-xs font-medium shrink-0 hover:bg-emerald-600/20 cursor-pointer"
                    >
                      <BellRing className="w-3.5 h-3.5" />
                      <span>{testSent ? 'Enviada' : 'Probar'}</span>
                    </button>
                  )}
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <Bell className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                      <div>
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                          Recordatorios activos
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Muestra alertas en pantalla y notificaciones del sistema.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateSettings({
                          notificationsEnabled: !settings.notificationsEnabled,
                        })
                      }
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-medium border cursor-pointer ${
                        settings.notificationsEnabled
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {settings.notificationsEnabled ? 'Activados' : 'Pausados'}
                    </button>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      {settings.soundEnabled ? (
                        <Volume2 className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                      ) : (
                        <VolumeX className="w-4 h-4 text-slate-400" />
                      )}
                      <div>
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                          Sonido suave al avisar
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Reproduce un tono breve cuando vence un recordatorio.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateSettings({soundEnabled: !settings.soundEnabled})
                      }
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-medium border cursor-pointer ${
                        settings.soundEnabled
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {settings.soundEnabled ? 'Con sonido' : 'Silencio'}
                    </button>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
                  <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                    Recordatorios programados ({scheduledTasks.length})
                  </h3>
                  {scheduledTasks.length > 0 ? (
                    <div className="max-h-48 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                      {scheduledTasks.map((t) => {
                        const due = formatDueDate(t.dueDate, t.dueTime);
                        return (
                          <div
                            key={t.id}
                            className="py-2 flex items-center justify-between gap-3 text-sm"
                          >
                            <span className="truncate text-slate-800 dark:text-slate-200">
                              {t.title}
                            </span>
                            <span className="text-xs font-mono-num text-slate-500 shrink-0">
                              {due.label}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400 py-2">
                      Ninguna tarea tiene recordatorio programado. Añade fecha y hora en cualquier tarea para activar su aviso.
                    </p>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'backup' && (
              <div className="space-y-5">
                {statusMessage && (
                  <div className="px-3.5 py-2.5 rounded-xl bg-emerald-500/12 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs font-medium flex items-center gap-2">
                    <Check className="w-4 h-4 shrink-0" />
                    <span>{statusMessage}</span>
                  </div>
                )}
                {errorMessage && (
                  <div className="px-3.5 py-2.5 rounded-xl bg-rose-500/12 border border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs font-medium">
                    {errorMessage}
                  </div>
                )}

                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 flex items-center justify-between gap-4">
                  <div className="space-y-0.5">
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      Copias automáticas en el dispositivo
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Última copia guardada: {formatRelativeTime(settings.lastBackupAt)}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSettings({
                        autoBackupEnabled: !settings.autoBackupEnabled,
                      })
                    }
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-medium border cursor-pointer ${
                      settings.autoBackupEnabled
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {settings.autoBackupEnabled ? 'Automático activo' : 'Pausado'}
                  </button>
                </div>

                {supportsFileSystemBackup() && (
                  <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100 flex items-center gap-2">
                        <FolderSync className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                        <span>Archivo sincronizado en carpeta local</span>
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {linkedFileHandle
                          ? `Vinculado a: ${linkedFileHandle.name} (se actualiza automáticamente)`
                          : 'Elige un archivo .json en tu equipo para guardar copias automáticas ahí.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={onLinkDeviceFile}
                      className="px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium hover:opacity-90 shrink-0 cursor-pointer"
                    >
                      {linkedFileHandle ? 'Cambiar archivo' : 'Vincular archivo'}
                    </button>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    onClick={async () => {
                      await onCreateManualSnapshot();
                      showTempStatus('Instantánea guardada en el dispositivo.');
                    }}
                    className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Guardar copia</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onExportJson();
                      showTempStatus('Archivo de respaldo descargado.');
                    }}
                    className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-medium cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Descargar JSON</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => backupFileInputRef.current?.click()}
                    className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-medium cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Importar JSON</span>
                  </button>
                  <input
                    ref={backupFileInputRef}
                    type="file"
                    accept="application/json,.json"
                    onChange={handleImportFile}
                    className="hidden"
                  />
                </div>

                <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
                  <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Historial en este dispositivo ({snapshots.length})
                  </h3>
                  {snapshots.length > 0 ? (
                    <div className="max-h-52 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                      {snapshots.map((snap) => (
                        <div
                          key={snap.id}
                          className="py-2.5 flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <FileJson className="w-4 h-4 text-slate-400 shrink-0" />
                            <div className="min-w-0">
                              <p className="text-xs font-medium text-slate-800 dark:text-slate-200 font-mono-num">
                                {formatSnapshotDate(snap.createdAt)}
                              </p>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                {snap.reason === 'auto' ? 'Automático' : 'Manual'} · {snap.taskCount} tareas · {snap.listCount} listas
                              </p>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={async () => {
                              await onRestoreSnapshot(snap);
                              showTempStatus('Estado restaurado desde la copia seleccionada.');
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-blue-600 dark:text-blue-400 hover:bg-blue-600/10 shrink-0 cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Restaurar</span>
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400 py-3">
                      Las copias automáticas aparecerán aquí conforme uses TaskLog.
                    </p>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'widgets' && (
              <div className="space-y-5">
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 space-y-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      Widgets de pantalla de inicio
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Configura tamaños, colores, estilo cristal o sólido y qué listas mostrar en tu tablero de inicio.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onOpenWidgetsView();
                      onClose();
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium cursor-pointer"
                  >
                    <LayoutGrid className="w-4 h-4" />
                    <span>Ir al tablero de widgets</span>
                  </button>
                </div>

                <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      Instalar TaskLog en tu dispositivo
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Úsala como aplicación independiente en tu pantalla de inicio, con acceso directo a Nueva tarea, Matriz y Widgets incluso sin conexión.
                    </p>
                  </div>
                  <div className="max-w-xs">
                    <PWAInstallButton />
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
