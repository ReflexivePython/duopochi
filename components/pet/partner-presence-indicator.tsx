'use client';

import { Radio, UserRoundCheck } from 'lucide-react';
import type { PartnerPresenceState } from '@/types/pet';

interface PartnerPresenceIndicatorProps {
  presence: PartnerPresenceState;
  memberCount: number;
}

export function PartnerPresenceIndicator({
  presence,
  memberCount,
}: PartnerPresenceIndicatorProps) {
  if (memberCount < 2) {
    return (
      <div className="flex items-center justify-between gap-3 py-1 text-sm">
        <div className="flex items-center gap-2.5 text-[#5C5046] dark:text-[#B9C1D0]">
          <Radio className="h-4 w-4 text-[#D88A10] dark:text-[#FFB845]" />
          <span className="font-medium">Esperando a que tu pareja se una</span>
        </div>
        <span className="font-mono text-xs font-semibold tabular-nums text-[#6E6257] dark:text-[#A7B0C0]">
          1/2
        </span>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-between gap-3 py-1 text-sm">
      <div className="flex items-center gap-2.5">
        <UserRoundCheck
          className={`h-4 w-4 ${
            presence.partnerOnline
              ? 'text-[#1F9169] dark:text-[#4CDCA9]'
              : 'text-[#8C7E70] dark:text-[#7E8799]'
          }`}
        />
        <span className="font-medium text-[#2B231D] dark:text-[#F4EFE6]">
          {presence.partnerOnline
            ? `${presence.partnerName ?? 'Tu pareja'} está conectada`
            : 'Tu pareja no está conectada ahora'}
        </span>
      </div>
      <span className="font-mono text-xs font-semibold tabular-nums text-[#6E6257] dark:text-[#A7B0C0]">
        {presence.onlineCount}/2
      </span>
    </div>
  );
}
