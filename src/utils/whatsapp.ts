import {formatDueDate} from './dates';

export interface DelegationMessageInput {
  title: string;
  notes?: string;
  dueDate?: string;
  dueTime?: string;
  subtasks?: {title: string; completed: boolean}[];
  delegatedTo?: string;
  listName?: string;
}

export function buildDelegationMessage(task: DelegationMessageInput): string {
  const recipient = task.delegatedTo?.trim();
  const greeting = recipient
    ? `Hola ${recipient}, te comparto una tarea para delegar:`
    : 'Hola, te comparto una tarea para delegar:';

  const lines: string[] = [greeting, '', `*${task.title.trim() || 'Nueva tarea'}*`];

  if (task.listName?.trim()) {
    lines.push(`Lista: ${task.listName.trim()}`);
  }

  const due = formatDueDate(task.dueDate, task.dueTime);
  if (due.label) {
    lines.push(`Fecha: ${due.label}`);
  }

  if (task.notes?.trim()) {
    lines.push(`Detalles: ${task.notes.trim()}`);
  }

  const pendingSubtasks = (task.subtasks || []).filter((s) => !s.completed);
  if (pendingSubtasks.length > 0) {
    lines.push('', 'Pasos:');
    for (const sub of pendingSubtasks) {
      lines.push(`- ${sub.title}`);
    }
  }

  lines.push('', 'Enviado desde TaskLog');
  return lines.join('\n');
}

export function buildWhatsAppUrl(task: DelegationMessageInput): string {
  const message = buildDelegationMessage(task);
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}
