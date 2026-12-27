'use client';

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    if (!audioCtx) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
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

export function playTone(
  frequency: number,
  duration = 0.09,
  type: OscillatorType = 'sine',
  volume = 0.08,
  slideTo?: number
) {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, ctx.currentTime);
    if (slideTo !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), ctx.currentTime + duration);
    }
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  } catch {
    // ignore audio errors
  }
}

export const gameSfx = {
  tap: () => playTone(520, 0.06, 'triangle', 0.06, 620),
  jump: () => playTone(380, 0.11, 'sine', 0.07, 680),
  score: () => {
    playTone(660, 0.08, 'triangle', 0.06);
    window.setTimeout(() => playTone(880, 0.12, 'triangle', 0.06), 65);
  },
  pickup: () => {
    playTone(540, 0.08, 'sine', 0.07, 860);
    window.setTimeout(() => playTone(980, 0.1, 'sine', 0.06), 70);
  },
  win: () => {
    playTone(523, 0.1, 'triangle', 0.07);
    window.setTimeout(() => playTone(659, 0.1, 'triangle', 0.07), 90);
    window.setTimeout(() => playTone(784, 0.18, 'triangle', 0.08), 180);
  },
  error: () => playTone(210, 0.18, 'sawtooth', 0.05, 130),
  layer: (step: number) => playTone(360 + Math.min(step, 8) * 42, 0.075, 'triangle', 0.06),
};
