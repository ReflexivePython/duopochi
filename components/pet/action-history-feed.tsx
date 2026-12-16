'use client';

import { ACTION_DELTAS } from '@/lib/pet/constants';
import type { PetActionRecord } from '@/types/pet';

interface ActionHistoryFeedProps {
  actions: PetActionRecord[];
}

function formatRelativeTime(isoDate: string): string {
  const diffMs = Math.max(0, Date.now() - new Date(isoDate).getTime());
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return 'ahora';
  if (minutes < 60) return `hace ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `hace ${hours} h`;
  const days = Math.floor(hours / 24);
  return `hace ${days} d`;
}

export function ActionHistoryFeed({ actions }: ActionHistoryFeedProps) {
  return (
    <div>
      <h2 className="font-[family-name:var(--font-display)] text-base font-semibold text-[#2B231D] dark:text-[#F4EFE6]">
        Historial reciente
      </h2>

      {actions.length === 0 ? (
        <p className="mt-3 text-sm text-[#6E6257] dark:text-[#A7B0C0]">
          Todavía no hay interacciones registradas. Prueba a saludarla o darle de comer.
        </p>
      ) : (
        <ul className="mt-3 divide-y divide-[#EAE2D4] dark:divide-[#2D3548]">
          {actions.slice(0, 6).map((action) => {
            const meta = ACTION_DELTAS[action.action_type];
            return (
              <li
                key={action.id}
                className="flex items-center justify-between gap-3 py-2.5 text-sm"
              >
                <p className="min-w-0 truncate text-[#2B231D] dark:text-[#F4EFE6]">
                  <span className="font-semibold">{action.actor_name}</span>{' '}
                  <span className="text-[#5C5046] dark:text-[#A7B0C0]">{meta.feedText}</span>
                </p>
                <span
                  suppressHydrationWarning
                  className="shrink-0 font-mono text-xs tabular-nums text-[#7C7064] dark:text-[#8E98AA]"
                >
                  {formatRelativeTime(action.created_at)}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
