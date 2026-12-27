'use client';

import type { PetActionType } from '@/types/pet';

const MUTE_STORAGE_KEY = 'duopochi-sound-muted';
const listeners = new Set<() => void>();

let audioCtx: AudioContext | null = null;
let mutedCache: boolean | null = null;

function readMutedFromStorage(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return localStorage.getItem(MUTE_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function isSoundMuted(): boolean {
  if (typeof window === 'undefined') return false;
  if (mutedCache === null) {
    mutedCache = readMutedFromStorage();
  }
  return mutedCache;
}

export function setSoundMuted(nextMuted: boolean) {
  mutedCache = nextMuted;
  try {
    localStorage.setItem(MUTE_STORAGE_KEY, nextMuted ? '1' : '0');
  } catch {
    // ignore storage errors
  }
  listeners.forEach((cb) => cb());
}

export function subscribeSoundMuted(callback: () => void) {
  listeners.add(callback);
  const onStorage = (e: StorageEvent) => {
    if (e.key === MUTE_STORAGE_KEY) {
      mutedCache = readMutedFromStorage();
      callback();
    }
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(callback);
    window.removeEventListener('storage', onStorage);
  };
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    if (!audioCtx) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      audioCtx = new Ctx();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => undefined);
    }
    return audioCtx;
  } catch {
    return null;
  }
}

interface MochiToneOptions {
  freq: number;
  duration?: number;
  type?: OscillatorType;
  volume?: number;
  slideTo?: number;
  delay?: number;
  attack?: number;
}

/**
 * Plays a soft, rounded "mochi / plushie" tone with gentle attack & decay
 * so there are never harsh clicks or sharp edges.
 */
function playMochiTone({
  freq,
  duration = 0.12,
  type = 'sine',
  volume = 0.085,
  slideTo,
  delay = 0,
  attack = 0.014,
}: MochiToneOptions) {
  if (isSoundMuted()) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const start = ctx.currentTime + delay;
    const end = start + duration;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    // Warm low-pass filter gives the soft plush toy character
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1600, start);
    filter.Q.setValueAtTime(1.2, start);

    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(60, slideTo), end);
    }

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume, start + Math.min(attack, duration * 0.4));
    gain.gain.exponentialRampToValueAtTime(0.0001, end);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(start);
    osc.stop(end + 0.02);
  } catch {
    // ignore audio errors
  }
}

export function playTone(
  frequency: number,
  duration = 0.09,
  type: OscillatorType = 'sine',
  volume = 0.08,
  slideTo?: number
) {
  playMochiTone({ freq: frequency, duration, type, volume, slideTo });
}

export const gameSfx = {
  // Soft squishy button pop
  tap: () => {
    playMochiTone({ freq: 390, slideTo: 560, duration: 0.085, volume: 0.08 });
    playMochiTone({ freq: 780, slideTo: 920, duration: 0.06, volume: 0.025, delay: 0.01 });
  },
  // Bouncy mochi hop
  jump: () => {
    playMochiTone({ freq: 330, slideTo: 610, duration: 0.13, volume: 0.085 });
  },
  // Cozy music-box point ding
  score: () => {
    playMochiTone({ freq: 587, slideTo: 620, duration: 0.11, volume: 0.075 });
    playMochiTone({ freq: 880, slideTo: 910, duration: 0.15, volume: 0.07, delay: 0.065 });
  },
  // Juicy droplet pickup (gas can / bonus)
  pickup: () => {
    playMochiTone({ freq: 480, slideTo: 790, duration: 0.1, volume: 0.08 });
    playMochiTone({ freq: 790, slideTo: 1080, duration: 0.12, volume: 0.065, delay: 0.07 });
  },
  // Cute plushie victory chime
  win: () => {
    playMochiTone({ freq: 523.25, duration: 0.13, volume: 0.075, delay: 0 });
    playMochiTone({ freq: 659.25, duration: 0.13, volume: 0.075, delay: 0.085 });
    playMochiTone({ freq: 783.99, duration: 0.14, volume: 0.08, delay: 0.17 });
    playMochiTone({ freq: 1046.5, duration: 0.24, volume: 0.075, delay: 0.255 });
  },
  // Gentle squishy bloop (cute, never harsh)
  error: () => {
    playMochiTone({ freq: 310, slideTo: 215, duration: 0.16, type: 'sine', volume: 0.085 });
    playMochiTone({ freq: 245, slideTo: 175, duration: 0.15, type: 'sine', volume: 0.06, delay: 0.08 });
  },
  // Warm marimba/mochi plop for stacking burger layers
  layer: (step: number) => {
    const base = 340 + Math.min(step, 8) * 44;
    playMochiTone({ freq: base, slideTo: base * 1.28, duration: 0.095, volume: 0.08 });
  },
};

export const uiSfx = {
  toggle: () => {
    playMochiTone({ freq: 440, slideTo: 580, duration: 0.075, volume: 0.065 });
  },
  copy: () => {
    playMochiTone({ freq: 660, duration: 0.08, volume: 0.065 });
    playMochiTone({ freq: 920, duration: 0.12, volume: 0.06, delay: 0.065 });
  },
  unmute: () => {
    playMochiTone({ freq: 520, slideTo: 690, duration: 0.09, volume: 0.075 });
    playMochiTone({ freq: 740, slideTo: 920, duration: 0.11, volume: 0.065, delay: 0.075 });
  },
};

export const petSfx = {
  feed: () => {
    // Plushie nom-nom + happy chirp
    playMochiTone({ freq: 300, slideTo: 420, duration: 0.08, volume: 0.08, delay: 0 });
    playMochiTone({ freq: 340, slideTo: 480, duration: 0.08, volume: 0.08, delay: 0.1 });
    playMochiTone({ freq: 560, slideTo: 720, duration: 0.14, volume: 0.075, delay: 0.21 });
  },
  play: () => {
    // Cheerful bouncy boing
    playMochiTone({ freq: 360, slideTo: 640, duration: 0.11, volume: 0.08, delay: 0 });
    playMochiTone({ freq: 520, slideTo: 780, duration: 0.12, volume: 0.07, delay: 0.095 });
  },
  sleep: () => {
    // Soft sleepy lullaby notes
    playMochiTone({ freq: 523.25, slideTo: 493.88, duration: 0.22, volume: 0.065, delay: 0 });
    playMochiTone({ freq: 392.0, slideTo: 349.23, duration: 0.28, volume: 0.06, delay: 0.18 });
  },
  pet: () => {
    // Cute affectionate plushie squish
    playMochiTone({ freq: 480, slideTo: 690, duration: 0.11, volume: 0.08, delay: 0 });
    playMochiTone({ freq: 620, slideTo: 820, duration: 0.13, volume: 0.07, delay: 0.085 });
  },
  partnerAction: () => {
    playMochiTone({ freq: 720, duration: 0.12, volume: 0.045, delay: 0 });
    playMochiTone({ freq: 960, duration: 0.16, volume: 0.04, delay: 0.08 });
  },
  playAction: (action: PetActionType) => {
    if (action === 'feed') petSfx.feed();
    else if (action === 'play') petSfx.play();
    else if (action === 'sleep') petSfx.sleep();
    else petSfx.pet();
  },
};
