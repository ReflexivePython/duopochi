'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { LogOut, Play, RotateCcw } from 'lucide-react';
import { gameSfx } from '@/lib/games/sound-fx';
import { drawPetSprite2D } from './pet-avatar-2d';
import type { PetSpecies } from '@/types/pet';

type Phase = 'ready' | 'playing' | 'gameover';

interface Pipe {
  x: number;
  gapY: number;
  gapH: number;
  passed: boolean;
}

const LOGICAL_W = 480;
const LOGICAL_H = 380;
const GROUND_H = 44;
const PET_X = 128;
const PET_RADIUS = 19;
const PIPE_W = 58;
const GRAVITY = 1040;
const JUMP_VY = -345;
const STORAGE_KEY = 'duopochi-flappy-best';

function loadBest(): number {
  try {
    const val = Number(localStorage.getItem(STORAGE_KEY) ?? '0');
    return Number.isFinite(val) ? val : 0;
  } catch {
    return 0;
  }
}

interface FlappyPetGameProps {
  species: PetSpecies;
  petName: string;
  onExit: () => void;
}

export function FlappyPetGame({ species, petName, onExit }: FlappyPetGameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [phase, setPhase] = useState<Phase>('ready');
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);

  const stateRef = useRef({
    phase: 'ready' as Phase,
    petY: LOGICAL_H * 0.44,
    petVy: 0,
    pipes: [] as Pipe[],
    spawnTimer: 0,
    scrollX: 0,
    elapsed: 0,
    score: 0,
    best: 0,
  });

  useEffect(() => {
    const saved = loadBest();
    stateRef.current.best = saved;
    queueMicrotask(() => setBest(saved));
  }, []);

  const resetGame = useCallback((autoStart = false) => {
    const st = stateRef.current;
    st.petY = LOGICAL_H * 0.44;
    st.petVy = autoStart ? JUMP_VY * 0.85 : 0;
    st.pipes = [];
    st.spawnTimer = 0.85;
    st.score = 0;
    st.phase = autoStart ? 'playing' : 'ready';
    setScore(0);
    setPhase(st.phase);
    if (autoStart) gameSfx.jump();
  }, []);

  const flap = useCallback(() => {
    const st = stateRef.current;
    if (st.phase === 'ready') {
      resetGame(true);
      return;
    }
    if (st.phase === 'playing') {
      st.petVy = JUMP_VY;
      gameSfx.jump();
    }
  }, [resetGame]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        if (stateRef.current.phase === 'gameover') {
          resetGame(true);
        } else {
          flap();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [flap, resetGame]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let frameId = 0;
    let lastTime = performance.now();
    let isDark = document.documentElement.classList.contains('dark');

    const themeObserver = new MutationObserver(() => {
      isDark = document.documentElement.classList.contains('dark');
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });

    const skyGradDark = ctx.createLinearGradient(0, 0, 0, LOGICAL_H - GROUND_H);
    skyGradDark.addColorStop(0, '#182235');
    skyGradDark.addColorStop(1, '#263652');

    const skyGradLight = ctx.createLinearGradient(0, 0, 0, LOGICAL_H - GROUND_H);
    skyGradLight.addColorStop(0, '#B9DFEE');
    skyGradLight.addColorStop(1, '#E2F2E9');

    const pipeGrad = ctx.createLinearGradient(0, 0, PIPE_W, 0);
    pipeGrad.addColorStop(0, '#5AD4A8');
    pipeGrad.addColorStop(0.32, '#34BF8E');
    pipeGrad.addColorStop(1, '#208964');

    const triggerGameOver = () => {
      const st = stateRef.current;
      if (st.phase === 'gameover') return;
      st.phase = 'gameover';
      setPhase('gameover');
      gameSfx.error();
      if (st.score > st.best) {
        st.best = st.score;
        setBest(st.best);
        try {
          localStorage.setItem(STORAGE_KEY, String(st.best));
        } catch {
          // ignore storage errors
        }
      }
    };

    const drawRoundedRect = (
      x: number,
      y: number,
      w: number,
      h: number,
      r: number
    ) => {
      const rr = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + rr, y);
      ctx.arcTo(x + w, y, x + w, y + h, rr);
      ctx.arcTo(x + w, y + h, x, y + h, rr);
      ctx.arcTo(x, y + h, x, y, rr);
      ctx.arcTo(x, y, x + w, y, rr);
      ctx.closePath();
    };

    const loop = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.04);
      lastTime = now;
      const st = stateRef.current;
      st.elapsed += dt;

      const speed = 158 + Math.min(st.score * 3.5, 95);

      if (st.phase === 'playing') {
        st.scrollX += speed * dt;
        st.petVy += GRAVITY * dt;
        st.petY += st.petVy * dt;

        st.spawnTimer -= dt;
        if (st.spawnTimer <= 0) {
          const gapH = Math.max(114, 146 - Math.min(st.score * 1.4, 30));
          const minY = 58 + gapH / 2;
          const maxY = LOGICAL_H - GROUND_H - 52 - gapH / 2;
          const gapY = minY + Math.random() * Math.max(20, maxY - minY);
          st.pipes.push({ x: LOGICAL_W + 20, gapY, gapH, passed: false });
          st.spawnTimer = Math.max(1.22, 1.62 - Math.min(st.score * 0.015, 0.36));
        }

        for (let i = st.pipes.length - 1; i >= 0; i--) {
          const p = st.pipes[i];
          p.x -= speed * dt;
          if (!p.passed && p.x + PIPE_W < PET_X - PET_RADIUS) {
            p.passed = true;
            st.score += 1;
            setScore(st.score);
            gameSfx.score();
          }
          if (p.x + PIPE_W < -30) {
            st.pipes.splice(i, 1);
          }

          // Collision check
          const hitX = PET_X + PET_RADIUS * 0.72 > p.x && PET_X - PET_RADIUS * 0.72 < p.x + PIPE_W;
          if (hitX) {
            const topBottom = p.gapY - p.gapH / 2;
            const botTop = p.gapY + p.gapH / 2;
            if (st.petY - PET_RADIUS * 0.72 < topBottom || st.petY + PET_RADIUS * 0.72 > botTop) {
              triggerGameOver();
            }
          }
        }

        if (st.petY + PET_RADIUS >= LOGICAL_H - GROUND_H) {
          st.petY = LOGICAL_H - GROUND_H - PET_RADIUS;
          triggerGameOver();
        } else if (st.petY - PET_RADIUS <= 0) {
          st.petY = PET_RADIUS;
          st.petVy = 0;
        }
      } else if (st.phase === 'ready') {
        st.scrollX += 46 * dt;
        st.petY = LOGICAL_H * 0.44 + Math.sin(st.elapsed * 3.4) * 10;
      }

      // 1. Cached sky gradient
      ctx.fillStyle = isDark ? skyGradDark : skyGradLight;
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      // Soft drifting clouds
      ctx.fillStyle = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.72)';
      for (let i = 0; i < 4; i++) {
        const cx = ((i * 155 - st.scrollX * 0.22) % (LOGICAL_W + 140) + (LOGICAL_W + 140)) % (LOGICAL_W + 140) - 70;
        const cy = 54 + (i % 2) * 38;
        ctx.beginPath();
        ctx.arc(cx, cy, 20, 0, Math.PI * 2);
        ctx.arc(cx + 18, cy - 8, 22, 0, Math.PI * 2);
        ctx.arc(cx + 38, cy, 18, 0, Math.PI * 2);
        ctx.fill();
      }

      // Far hills
      ctx.fillStyle = isDark ? '#213044' : '#B5D7C5';
      for (let i = 0; i < 5; i++) {
        const hx = ((i * 140 - st.scrollX * 0.35) % (LOGICAL_W + 180) + (LOGICAL_W + 180)) % (LOGICAL_W + 180) - 90;
        ctx.beginPath();
        ctx.arc(hx, LOGICAL_H - GROUND_H + 14, 72, Math.PI, 0);
        ctx.fill();
      }

      // 2. 2.5D Bubble Pipes (reusing a single cached gradient via translation)
      ctx.fillStyle = pipeGrad;
      ctx.strokeStyle = '#1B6E50';
      ctx.lineWidth = 2.5;
      for (const p of st.pipes) {
        const topH = p.gapY - p.gapH / 2;
        const botY = p.gapY + p.gapH / 2;
        const botH = LOGICAL_H - GROUND_H - botY;

        ctx.save();
        ctx.translate(p.x, 0);

        // Top pipe body
        ctx.fillStyle = pipeGrad;
        drawRoundedRect(0, -12, PIPE_W, Math.max(12, topH + 12), 10);
        ctx.fill();
        ctx.stroke();

        // Top pipe cap
        drawRoundedRect(-5, topH - 22, PIPE_W + 10, 22, 9);
        ctx.fill();
        ctx.stroke();

        // Bottom pipe body
        drawRoundedRect(0, botY, PIPE_W, Math.max(12, botH + 12), 10);
        ctx.fill();
        ctx.stroke();

        // Bottom pipe cap
        drawRoundedRect(-5, botY, PIPE_W + 10, 22, 9);
        ctx.fill();
        ctx.stroke();

        // Specular highlight stripe
        ctx.fillStyle = 'rgba(255,255,255,0.28)';
        ctx.fillRect(10, Math.max(0, botY + 26), 8, Math.max(0, botH - 26));
        if (topH > 26) {
          ctx.fillRect(10, 0, 8, topH - 26);
        }

        ctx.restore();
      }

      // 3. Ground strip
      ctx.fillStyle = isDark ? '#2F3B4F' : '#85C392';
      ctx.fillRect(0, LOGICAL_H - GROUND_H, LOGICAL_W, 14);
      ctx.fillStyle = isDark ? '#232B3A' : '#C9A97E';
      ctx.fillRect(0, LOGICAL_H - GROUND_H + 14, LOGICAL_W, GROUND_H - 14);
      ctx.strokeStyle = isDark ? '#1A202D' : '#A9885D';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, LOGICAL_H - GROUND_H);
      ctx.lineTo(LOGICAL_W, LOGICAL_H - GROUND_H);
      ctx.stroke();

      // Scrolling grass dashes
      ctx.fillStyle = isDark ? '#435570' : '#65A875';
      const dashW = 28;
      const offset = st.scrollX % (dashW * 2);
      for (let gx = -offset; gx < LOGICAL_W + dashW; gx += dashW * 2) {
        drawRoundedRect(gx, LOGICAL_H - GROUND_H + 3, dashW, 7, 3);
        ctx.fill();
      }

      // 4. Current Couple's Pet Sprite
      const tilt = Math.max(-0.48, Math.min(0.68, st.petVy / 520));
      drawPetSprite2D(ctx, species, PET_X, st.petY, PET_RADIUS, {
        tilt,
        flapPhase: st.elapsed * (st.phase === 'playing' ? 14 : 6),
        blink: st.phase === 'gameover',
      });

      frameId = requestAnimationFrame(loop);
    };

    frameId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(frameId);
      themeObserver.disconnect();
    };
  }, [species]);

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="bubble-inset flex w-full max-w-[480px] items-center justify-between rounded-[22px] px-4 py-2.5 text-sm">
        <div>
          <span className="text-xs text-[#6E6257] dark:text-[#A7B0C0]">Puntos </span>
          <span className="font-mono font-bold tabular-nums text-[#2B231D] dark:text-[#F4EFE6]">
            {score}
          </span>
        </div>
        <div className="font-medium text-[#6E6257] dark:text-[#A7B0C0]">{petName}</div>
        <div>
          <span className="text-xs text-[#6E6257] dark:text-[#A7B0C0]">Récord </span>
          <span className="font-mono font-bold tabular-nums text-[#2B231D] dark:text-[#F4EFE6]">
            {best}
          </span>
        </div>
      </div>

      <div className="bubble-inset relative w-full max-w-[480px] overflow-hidden rounded-[28px]">
        <canvas
          ref={canvasRef}
          width={LOGICAL_W}
          height={LOGICAL_H}
          onPointerDown={(e) => {
            e.preventDefault();
            if (phase !== 'gameover') flap();
          }}
          className="block h-auto w-full touch-none select-none cursor-pointer"
          aria-label="Juego Flappy con tu mascota"
        />

        {phase === 'ready' && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-black/10 p-4 text-center">
            <div className="bubble-card pointer-events-auto rounded-[28px] px-6 py-5">
              <p className="font-[family-name:var(--font-display)] text-xl font-bold text-[#2B231D] dark:text-[#F4EFE6]">
                Flappy {petName}
              </p>
              <p className="mt-1 text-xs text-[#6E6257] dark:text-[#A7B0C0]">
                Toca la pantalla o pulsa Espacio para volar
              </p>
              <button
                type="button"
                onClick={() => resetGame(true)}
                className="bubble-btn bubble-btn-mint mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-full px-6 py-2 text-sm font-semibold"
              >
                <Play className="h-4 w-4" />
                <span>Empezar</span>
              </button>
            </div>
          </div>
        )}

        {phase === 'gameover' && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/35 p-4 text-center">
            <div className="bubble-card w-full max-w-[270px] rounded-[30px] p-6">
              <p className="font-[family-name:var(--font-display)] text-xl font-bold text-[#2B231D] dark:text-[#F4EFE6]">
                ¡Buen vuelo!
              </p>
              <p className="mt-1.5 font-mono text-sm tabular-nums text-[#6E6257] dark:text-[#A7B0C0]">
                Puntos: <strong className="text-[#2B231D] dark:text-[#F4EFE6]">{score}</strong> · Récord:{' '}
                <strong className="text-[#2B231D] dark:text-[#F4EFE6]">{best}</strong>
              </p>
              <div className="mt-5 flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => resetGame(true)}
                  className="bubble-btn bubble-btn-coral flex min-h-[46px] flex-1 items-center justify-center gap-1.5 rounded-full px-4 text-sm font-semibold whitespace-nowrap"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Repetir</span>
                </button>
                <button
                  type="button"
                  onClick={onExit}
                  className="bubble-btn bubble-btn-cream flex min-h-[46px] items-center justify-center gap-1.5 rounded-full px-4 text-sm font-semibold whitespace-nowrap"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Salir</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      <p className="text-xs text-[#6E6257] dark:text-[#A7B0C0]">
        Toca el escenario o usa Espacio / Flecha arriba
      </p>
    </div>
  );
}
