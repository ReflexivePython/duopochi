'use client';

import { useSyncExternalStore } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import {
  isSoundMuted,
  setSoundMuted,
  subscribeSoundMuted,
  uiSfx,
} from '@/lib/games/sound-fx';

export function SoundToggle() {
  const muted = useSyncExternalStore(subscribeSoundMuted, isSoundMuted, () => false);

  const toggleSound = () => {
    const nextMuted = !muted;
    setSoundMuted(nextMuted);
    if (!nextMuted) {
      uiSfx.unmute();
    }
  };

  return (
    <button
      type="button"
      onClick={toggleSound}
      className="bubble-btn bubble-btn-cream flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full p-2.5 shrink-0"
      aria-label={muted ? 'Activar sonidos' : 'Silenciar sonidos'}
      title={muted ? 'Activar sonidos' : 'Silenciar sonidos'}
      aria-pressed={!muted}
    >
      {muted ? (
        <VolumeX className="h-4 w-4 text-[#8C7E70] dark:text-[#7E8799]" />
      ) : (
        <Volume2 className="h-4 w-4 text-[#208964] dark:text-[#4CDCA9]" />
      )}
    </button>
  );
}
