import React, {useState} from 'react';
import {Check, Copy, MessageCircle, User} from 'lucide-react';
import {
  DelegationMessageInput,
  buildDelegationMessage,
  buildWhatsAppUrl,
} from '../utils/whatsapp';

interface DelegationPanelProps {
  delegatedTo: string;
  onChangeDelegatedTo: (value: string) => void;
  taskInfo: Omit<DelegationMessageInput, 'delegatedTo'>;
  compact?: boolean;
}

export const DelegationPanel: React.FC<DelegationPanelProps> = ({
  delegatedTo,
  onChangeDelegatedTo,
  taskInfo,
  compact = false,
}) => {
  const [copied, setCopied] = useState(false);

  const payload: DelegationMessageInput = {
    ...taskInfo,
    delegatedTo,
  };

  const waUrl = buildWhatsAppUrl(payload);
  const canShare = Boolean(taskInfo.title.trim());

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(buildDelegationMessage(payload));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback ignored if blocked by browser policy
    }
  };

  return (
    <div
      className={`rounded-xl border border-amber-200/80 dark:border-amber-800/70 bg-amber-50/70 dark:bg-amber-950/25 ${
        compact ? 'p-2.5 space-y-2' : 'p-3.5 space-y-2.5'
      }`}
    >
      <div className="flex items-center gap-2">
        <User className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" />
        <input
          type="text"
          value={delegatedTo}
          onChange={(e) => onChangeDelegatedTo(e.target.value)}
          placeholder="¿A quién le delegas esta tarea?"
          aria-label="Nombre de la persona delegada"
          className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg text-xs sm:text-sm bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800/70 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] text-amber-800/80 dark:text-amber-300/80">
          {delegatedTo.trim()
            ? `Mensaje listo para ${delegatedTo.trim()}`
            : 'Escribe un nombre o envía directo por WhatsApp'}
        </span>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleCopy}
            disabled={!canShare}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                <span>Copiado</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copiar</span>
              </>
            )}
          </button>

          {canShare ? (
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors whitespace-nowrap"
            >
              <MessageCircle className="w-3.5 h-3.5 shrink-0" />
              <span>Enviar por WhatsApp</span>
            </a>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600/40 text-white/90 whitespace-nowrap select-none">
              <MessageCircle className="w-3.5 h-3.5 shrink-0" />
              <span>Enviar por WhatsApp</span>
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
