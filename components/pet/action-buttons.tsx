'use client';

import { Cookie, Gamepad2, Heart, Moon } from 'lucide-react';
import type { PetActionType } from '@/types/pet';

interface ActionButtonsProps {
  onAction: (action: PetActionType) => void;
  disabledAction: boolean;
  lastAction: PetActionType | null;
}

const BUTTONS: Array<{
  type: PetActionType;
  label: string;
  icon: typeof Cookie;
  variantClass: string;
}> = [
  {
    type: 'feed',
    label: 'Alimentar',
    icon: Cookie,
    variantClass: 'bubble-btn-amber',
  },
  {
    type: 'play',
    label: 'Jugar',
    icon: Gamepad2,
    variantClass: 'bubble-btn-sky',
  },
  {
    type: 'sleep',
    label: 'Descansar',
    icon: Moon,
    variantClass: 'bubble-btn-mint',
  },
  {
    type: 'pet',
    label: 'Mimar',
    icon: Heart,
    variantClass: 'bubble-btn-coral',
  },
];

export function ActionButtons({
  onAction,
  disabledAction,
  lastAction,
}: ActionButtonsProps) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {BUTTONS.map((btn) => {
        const Icon = btn.icon;
        const isTriggering = disabledAction && lastAction === btn.type;
        return (
          <button
            key={btn.type}
            type="button"
            disabled={disabledAction}
            onClick={() => onAction(btn.type)}
            className={`bubble-btn ${btn.variantClass} flex min-h-[54px] items-center justify-center gap-2 rounded-full px-4 py-3 text-sm font-semibold whitespace-nowrap shrink-0 disabled:cursor-wait disabled:opacity-75`}
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span>{isTriggering ? '...' : btn.label}</span>
          </button>
        );
      })}
    </div>
  );
}
