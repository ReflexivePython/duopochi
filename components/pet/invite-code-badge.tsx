'use client';

import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { uiSfx } from '@/lib/games/sound-fx';

interface InviteCodeBadgeProps {
  inviteCode: string;
}

export function InviteCodeBadge({ inviteCode }: InviteCodeBadgeProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(inviteCode);
      setCopied(true);
      uiSfx.copy();
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="bubble-inset flex items-center justify-between gap-3 rounded-[22px] px-4 py-3">
      <div>
        <span className="block text-xs font-medium text-[#6E6257] dark:text-[#A7B0C0]">
          Código para tu pareja
        </span>
        <span className="font-mono text-lg font-bold tracking-[0.2em] text-[#2B231D] dark:text-[#F4EFE6]">
          {inviteCode}
        </span>
      </div>
      <button
        type="button"
        onClick={handleCopy}
        className="bubble-btn bubble-btn-cream inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0"
      >
        {copied ? (
          <>
            <Check className="h-3.5 w-3.5 text-[#1F9169] dark:text-[#4CDCA9]" />
            <span>Copiado</span>
          </>
        ) : (
          <>
            <Copy className="h-3.5 w-3.5 text-[#6E6257] dark:text-[#A7B0C0]" />
            <span>Copiar</span>
          </>
        )}
      </button>
    </div>
  );
}
