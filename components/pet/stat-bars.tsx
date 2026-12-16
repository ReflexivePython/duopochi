'use client';

import { BatteryCharging, Cookie, Smile } from 'lucide-react';
import type { PetStats } from '@/types/pet';

interface StatBarsProps {
  stats: PetStats;
}

export function StatBars({ stats }: StatBarsProps) {
  const items = [
    {
      id: 'hunger',
      label: 'Hambre',
      value: stats.hunger,
      icon: Cookie,
      fillClass: 'bg-gradient-to-r from-[#FFAE3D] to-[#F59714]',
      iconColor: 'text-[#D88008] dark:text-[#FFBA4D]',
      lowWarning: stats.hunger <= 25 ? 'Tiene hambre' : null,
    },
    {
      id: 'happiness',
      label: 'Felicidad',
      value: stats.happiness,
      icon: Smile,
      fillClass: 'bg-gradient-to-r from-[#FF7B6B] to-[#F26B5B]',
      iconColor: 'text-[#D95344] dark:text-[#FF8C7E]',
      lowWarning: stats.happiness <= 30 ? 'Quiere mimos' : null,
    },
    {
      id: 'energy',
      label: 'Energía',
      value: stats.energy,
      icon: BatteryCharging,
      fillClass: 'bg-gradient-to-r from-[#3ED09D] to-[#28B382]',
      iconColor: 'text-[#1F9169] dark:text-[#4CDCA9]',
      lowWarning: stats.energy <= 22 ? 'Con sueño' : null,
    },
  ];

  return (
    <div className="space-y-4">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <div key={item.id}>
            <div className="mb-1.5 flex items-center justify-between gap-2 text-sm">
              <div className="flex items-center gap-2 font-semibold text-[#2B231D] dark:text-[#F4EFE6]">
                <Icon className={`h-4 w-4 ${item.iconColor}`} />
                <span>{item.label}</span>
                {item.lowWarning && (
                  <span className="text-xs font-medium text-[#C84839] dark:text-[#FF8A7A]">
                    · {item.lowWarning}
                  </span>
                )}
              </div>
              <span className="font-mono text-sm font-semibold tabular-nums text-[#2B231D] dark:text-[#F4EFE6]">
                {item.value}%
              </span>
            </div>
            <div
              className="bubble-inset h-5 w-full overflow-hidden rounded-full p-1"
              role="progressbar"
              aria-label={item.label}
              aria-valuenow={item.value}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className={`h-full rounded-full shadow-[inset_0_2px_0_rgba(255,255,255,0.5)] transition-[width] duration-300 ${item.fillClass}`}
                style={{ width: `${Math.max(4, item.value)}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
