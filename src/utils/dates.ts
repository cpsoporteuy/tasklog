export function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTomorrowIso(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function formatDueDate(isoDate?: string, dueTime?: string): {
  label: string;
  isOverdue: boolean;
  isToday: boolean;
} {
  if (!isoDate) {
    return {label: '', isOverdue: false, isToday: false};
  }

  const today = getTodayIso();
  const tomorrow = getTomorrowIso();

  let dayLabel = isoDate;
  if (isoDate === today) {
    dayLabel = 'Hoy';
  } else if (isoDate === tomorrow) {
    dayLabel = 'Mañana';
  } else {
    const [y, m, d] = isoDate.split('-').map(Number);
    const dateObj = new Date(y, (m || 1) - 1, d || 1);
    dayLabel = new Intl.DateTimeFormat('es-ES', {
      day: 'numeric',
      month: 'short',
    }).format(dateObj);
  }

  const label = dueTime ? `${dayLabel}, ${dueTime}` : dayLabel;

  let isOverdue = false;
  if (isoDate < today) {
    isOverdue = true;
  } else if (isoDate === today && dueTime) {
    const now = new Date();
    const [hh, mm] = dueTime.split(':').map(Number);
    const target = new Date();
    target.setHours(hh || 0, mm || 0, 0, 0);
    if (target.getTime() < now.getTime()) {
      isOverdue = true;
    }
  }

  return {
    label,
    isOverdue,
    isToday: isoDate === today,
  };
}

export function formatRelativeTime(timestamp?: number): string {
  if (!timestamp) return 'Sin respaldos aún';
  const diffSec = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (diffSec < 15) return 'Hace unos segundos';
  if (diffSec < 60) return `Hace ${diffSec} s`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `Hace ${diffMin} min`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `Hace ${diffHours} h`;
  return new Intl.DateTimeFormat('es-ES', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(timestamp));
}

export function formatSnapshotDate(timestamp: number): string {
  return new Intl.DateTimeFormat('es-ES', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(timestamp));
}
