'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Fuel, LogOut, Play, RotateCcw } from 'lucide-react';
import { gameSfx } from '@/lib/games/sound-fx';
import { drawPetSprite2D } from './pet-avatar-2d';
import type { PetSpecies } from '@/types/pet';

type Phase = 'ready' | 'playing' | 'gameover';
type EndReason = 'flipped' | 'fuel' | null;

interface FuelCan {
  x: number;
  collected: boolean;
}

interface Obstacle {
  x: number;
  kind: 'rock' | 'log';
  radius: number;
  hit: boolean;
}

const LOGICAL_W = 540;
const LOGICAL_H = 340;
const WHEEL_BASE = 54;
const WHEEL_R = 14;
const STORAGE_KEY = 'duopochi-hill-best';

function loadBest(): number {
  try {
    const val = Number(localStorage.getItem(STORAGE_KEY) ?? '0');
    return Number.isFinite(val) ? val : 0;
  } catch {
    return 0;
  }
}

/**
 * Deterministic infinite rolling terrain heightfield (y increases downward).
 */
function terrainHeightAt(x: number): number {
  const distFactor = Math.min(Math.max(0, x) / 3600, 1);
  const amp = 1 + distFactor * 0.68;
  const h =
    238 +
    Math.sin(x * 0.0046) * (36 * amp) +
    Math.sin(x * 0.0112 + 1.3) * (20 * amp) +
    Math.sin(x * 0.023 + 2.7) * (8 * (0.6 + distFactor * 0.8));
  return h;
}

function terrainSlopeAt(x: number): number {
  const eps = 2;
  return (terrainHeightAt(x + eps) - terrainHeightAt(x - eps)) / (eps * 2);
}

interface HillClimbGameProps {
  species: PetSpecies;
  petName: string;
  onExit: () => void;
}

export function HillClimbGame({ species, petName, onExit }: HillClimbGameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [phase, setPhase] = useState<Phase>('ready');
  const [distance, setDistance] = useState(0);
  const [best, setBest] = useState(0);
  const [fuel, setFuel] = useState(100);
  const [cans, setCans] = useState(0);
  const [endReason, setEndReason] = useState<EndReason>(null);

  const controlsRef = useRef({ gas: false, brake: false });
  const stateRef = useRef({
    phase: 'ready' as Phase,
    carX: 80,
    carY: terrainHeightAt(80) - WHEEL_R - 8,
    vx: 0,
    vy: 0,
    angle: 0,
    angVel: 0,
    wheelSpin: 0,
    grounded: true,
    fuel: 100,
    cans: 0,
    maxX: 80,
    best: 0,
    upsideDownTimer: 0,
    fuelCans: [] as FuelCan[],
    obstacles: [] as Obstacle[],
    nextFuelX: 430,
    nextObsX: 540,
    hudTimer: 0,
  });

  useEffect(() => {
    const saved = loadBest();
    stateRef.current.best = saved;
    queueMicrotask(() => setBest(saved));
  }, []);

  const populateAhead = useCallback(() => {
    const st = stateRef.current;
    const horizon = st.carX + 950;
    while (st.nextFuelX < horizon) {
      st.fuelCans.push({ x: st.nextFuelX, collected: false });
      st.nextFuelX += 420 + Math.random() * 140;
    }
    while (st.nextObsX < horizon) {
      const kind = Math.random() > 0.45 ? 'rock' : 'log';
      st.obstacles.push({
        x: st.nextObsX,
        kind,
        radius: kind === 'rock' ? 14 : 11,
        hit: false,
      });
      st.nextObsX += 310 + Math.random() * 230;
    }
    // Prune far behind
    const behind = st.carX - 300;
    st.fuelCans = st.fuelCans.filter((c) => c.x > behind);
    st.obstacles = st.obstacles.filter((o) => o.x > behind);
  }, []);

  const resetGame = useCallback(
    (autoStart = false) => {
      const st = stateRef.current;
      st.carX = 80;
      st.carY = terrainHeightAt(80) - WHEEL_R - 8;
      st.vx = 0;
      st.vy = 0;
      st.angle = 0;
      st.angVel = 0;
      st.wheelSpin = 0;
      st.grounded = true;
      st.fuel = 100;
      st.cans = 0;
      st.maxX = 80;
      st.upsideDownTimer = 0;
      st.fuelCans = [];
      st.obstacles = [];
      st.nextFuelX = 430;
      st.nextObsX = 560;
      st.phase = autoStart ? 'playing' : 'ready';
      controlsRef.current.gas = false;
      controlsRef.current.brake = false;
      populateAhead();
      setDistance(0);
      setFuel(100);
      setCans(0);
      setEndReason(null);
      setPhase(st.phase);
      if (autoStart) gameSfx.tap();
    },
    [populateAhead]
  );

  useEffect(() => {
    populateAhead();
  }, [populateAhead]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        controlsRef.current.gas = true;
      } else if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault();
        controlsRef.current.brake = true;
      } else if (e.code === 'Space' && stateRef.current.phase !== 'playing') {
        e.preventDefault();
        resetGame(true);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        controlsRef.current.gas = false;
      } else if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        controlsRef.current.brake = false;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [resetGame]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let frameId = 0;
    let lastTime = performance.now();

    const finishGame = (reason: EndReason) => {
      const st = stateRef.current;
      if (st.phase === 'gameover') return;
      st.phase = 'gameover';
      controlsRef.current.gas = false;
      controlsRef.current.brake = false;
      setEndReason(reason);
      setPhase('gameover');
      gameSfx.error();
      const distM = Math.max(0, Math.floor((st.maxX - 80) / 14));
      setDistance(distM);
      if (distM > st.best) {
        st.best = distM;
        setBest(st.best);
        try {
          localStorage.setItem(STORAGE_KEY, String(st.best));
        } catch {
          // ignore
        }
      }
    };

    const loop = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.035);
      lastTime = now;
      const st = stateRef.current;
      const ctrl = controlsRef.current;
      const isDark = document.documentElement.classList.contains('dark');

      if (st.phase === 'playing') {
        populateAhead();

        // Fuel consumption
        const burnRate = ctrl.gas ? 6.2 : ctrl.brake ? 4.4 : 3.2;
        st.fuel = Math.max(0, st.fuel - burnRate * dt);
        const hasFuel = st.fuel > 0;

        const backX = st.carX - Math.cos(st.angle) * (WHEEL_BASE * 0.5);
        const frontX = st.carX + Math.cos(st.angle) * (WHEEL_BASE * 0.5);
        const groundBackY = terrainHeightAt(backX);
        const groundFrontY = terrainHeightAt(frontX);
        const groundMidY = (groundBackY + groundFrontY) * 0.5;
        const slopeAngle = Math.atan2(groundFrontY - groundBackY, Math.max(10, frontX - backX));

        // Drive acceleration & air tilt
        const accel = 420;
        const brakeForce = 330;

        if (st.grounded) {
          if (hasFuel && ctrl.gas) {
            st.vx += accel * dt;
            // Nose slightly lifts under strong acceleration
            st.angVel -= 1.35 * dt;
          } else if (hasFuel && ctrl.brake) {
            st.vx -= brakeForce * dt;
            st.angVel += 1.25 * dt;
          } else {
            // Rolling friction
            st.vx *= Math.pow(0.55, dt);
          }

          // Slope gravity component
          st.vx += Math.sin(slopeAngle) * 320 * dt;
          st.vx = Math.max(-165, Math.min(390, st.vx));

          // Smoothly align chassis to slope unless tipping strongly
          const angleDiff = slopeAngle - st.angle;
          st.angVel += angleDiff * 13 * dt;
          st.angVel *= Math.pow(0.08, dt);
        } else {
          // Air pitch control (classic Hill Climb feel!)
          if (ctrl.gas) st.angVel -= 4.2 * dt;
          if (ctrl.brake) st.angVel += 4.2 * dt;
          st.angVel *= Math.pow(0.45, dt);
        }

        // Gravity & integrate motion
        st.vy += 680 * dt;
        st.carX += st.vx * dt;
        st.carY += st.vy * dt;
        st.angle += st.angVel * dt;
        st.wheelSpin += (st.vx * dt) / WHEEL_R;

        // Clamp left boundary
        if (st.carX < 40) {
          st.carX = 40;
          st.vx = Math.max(0, st.vx);
        }

        // Check ground contact for chassis bottom / wheels
        const rideY = groundMidY - WHEEL_R - 7;
        if (st.carY >= rideY) {
          const impactVy = st.vy;
          st.carY = rideY;
          if (impactVy > 130) {
            st.vy = -impactVy * 0.22;
            // Hard landing bounce adds wobble
            st.angVel += (Math.random() - 0.5) * 1.4;
          } else {
            st.vy = 0;
          }
          st.grounded = true;
        } else {
          st.grounded = false;
        }

        // Obstacles (rocks & logs that bounce and can flip the car)
        for (const obs of st.obstacles) {
          if (obs.hit) continue;
          const oy = terrainHeightAt(obs.x) - obs.radius * 0.65;
          const dx = st.carX - obs.x;
          const dy = st.carY - oy;
          if (Math.abs(dx) < 32 && Math.abs(dy) < 28) {
            obs.hit = true;
            st.vy = -195;
            st.vx *= 0.72;
            // Kick the nose up so aggressive driving risks flipping
            st.angVel -= (obs.kind === 'rock' ? 3.8 : 2.9) + Math.min(st.vx / 140, 2.2);
            st.grounded = false;
            gameSfx.tap();
          }
        }

        // Collect gasoline cans
        for (const can of st.fuelCans) {
          if (can.collected) continue;
          const cy = terrainHeightAt(can.x) - 18;
          if (Math.hypot(st.carX - can.x, st.carY - cy) < 38) {
            can.collected = true;
            st.fuel = Math.min(100, st.fuel + 42);
            st.cans += 1;
            setCans(st.cans);
            gameSfx.pickup();
          }
        }

        // Track max distance
        if (st.carX > st.maxX) {
          st.maxX = st.carX;
        }

        // Normalize angle to [-PI, PI] for flip detection
        const normAngle = Math.atan2(Math.sin(st.angle), Math.cos(st.angle));
        if (Math.abs(normAngle) > 1.88 && st.grounded) {
          st.upsideDownTimer += dt;
          if (st.upsideDownTimer > 0.28) {
            finishGame('flipped');
          }
        } else if (Math.abs(normAngle) > 2.35) {
          st.upsideDownTimer += dt;
          if (st.upsideDownTimer > 0.45) {
            finishGame('flipped');
          }
        } else {
          st.upsideDownTimer = 0;
        }

        // Out of fuel detection (after rolling to stop)
        if (st.fuel <= 0 && Math.abs(st.vx) < 12) {
          finishGame('fuel');
        }

        st.hudTimer += dt;
        if (st.hudTimer > 0.1) {
          st.hudTimer = 0;
          setFuel(Math.round(st.fuel));
          setDistance(Math.max(0, Math.floor((st.maxX - 80) / 14)));
        }
      }

      // --- Render ---
      const camX = st.carX - 150;
      const camY = st.carY - 190;

      // Sky background
      const skyGrad = ctx.createLinearGradient(0, 0, 0, LOGICAL_H);
      if (isDark) {
        skyGrad.addColorStop(0, '#141B29');
        skyGrad.addColorStop(1, '#26344C');
      } else {
        skyGrad.addColorStop(0, '#9AD3F0');
        skyGrad.addColorStop(1, '#E6F2D9');
      }
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      // Sun / Moon
      ctx.fillStyle = isDark ? '#F5E7B8' : '#FFE082';
      ctx.beginPath();
      ctx.arc(445, 62, 26, 0, Math.PI * 2);
      ctx.fill();

      // Parallax background mountains
      ctx.fillStyle = isDark ? '#1D293B' : '#A9CBE0';
      ctx.beginPath();
      ctx.moveTo(0, LOGICAL_H);
      for (let sx = 0; sx <= LOGICAL_W; sx += 24) {
        const wx = sx + camX * 0.18;
        const my = 152 + Math.sin(wx * 0.004) * 32 + Math.cos(wx * 0.009) * 16;
        ctx.lineTo(sx, my);
      }
      ctx.lineTo(LOGICAL_W, LOGICAL_H);
      ctx.closePath();
      ctx.fill();

      ctx.save();
      ctx.translate(-camX, -camY * 0.45);

      // Terrain fill (earth + lush grass cap)
      ctx.fillStyle = isDark ? '#3B2F2B' : '#9B6F4A';
      ctx.beginPath();
      const startWx = Math.floor(camX / 12) * 12 - 24;
      const endWx = camX + LOGICAL_W + 48;
      ctx.moveTo(startWx, LOGICAL_H + 300);
      for (let wx = startWx; wx <= endWx; wx += 12) {
        ctx.lineTo(wx, terrainHeightAt(wx));
      }
      ctx.lineTo(endWx, LOGICAL_H + 300);
      ctx.closePath();
      ctx.fill();

      // Thick 2.5D Grass Strip
      ctx.strokeStyle = isDark ? '#3F8E6E' : '#4EA969';
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let wx = startWx; wx <= endWx; wx += 12) {
        const wy = terrainHeightAt(wx);
        if (wx === startWx) ctx.moveTo(wx, wy + 2);
        else ctx.lineTo(wx, wy + 2);
      }
      ctx.stroke();

      // Obstacles (Rocks & Wooden Logs)
      for (const obs of st.obstacles) {
        const oy = terrainHeightAt(obs.x) - obs.radius * 0.45;
        if (obs.kind === 'rock') {
          ctx.fillStyle = isDark ? '#697489' : '#7E8791';
          ctx.strokeStyle = isDark ? '#434C5E' : '#565E66';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(obs.x, oy, obs.radius, Math.PI, 0);
          ctx.lineTo(obs.x + obs.radius, oy + 6);
          ctx.lineTo(obs.x - obs.radius, oy + 6);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.fillStyle = '#8F5A34';
          ctx.strokeStyle = '#5C371D';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(obs.x, oy, obs.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#C9966B';
          ctx.beginPath();
          ctx.arc(obs.x, oy, obs.radius * 0.45, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 2.5D Red Gasoline Cans
      for (const can of st.fuelCans) {
        if (can.collected) continue;
        const cy = terrainHeightAt(can.x) - 24;
        const slope = Math.atan(terrainSlopeAt(can.x)) * 0.6;
        ctx.save();
        ctx.translate(can.x, cy);
        ctx.rotate(slope);
        // Handle
        ctx.fillStyle = '#B83328';
        ctx.fillRect(-6, -15, 12, 6);
        // Body
        ctx.fillStyle = '#F25547';
        ctx.strokeStyle = '#A1271E';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(-12, -10, 24, 24, 5);
        ctx.fill();
        ctx.stroke();
        // Shine + F mark
        ctx.fillStyle = 'rgba(255,255,255,0.32)';
        ctx.fillRect(-8, -6, 5, 16);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('F', 1, 7);
        ctx.restore();
      }

      // 2.5D Car + Current Pet Driver
      ctx.save();
      ctx.translate(st.carX, st.carY);
      ctx.rotate(st.angle);

      // Pet peeking above the chassis seat
      drawPetSprite2D(ctx, species, -4, -22, 13, {
        tilt: 0,
        flapPhase: st.wheelSpin * 0.35,
        blink: st.phase === 'gameover',
      });

      // Car body (2.5D coral jeep)
      ctx.fillStyle = '#F26B5B';
      ctx.strokeStyle = '#BD4234';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(-34, -14, 68, 22, 9);
      ctx.fill();
      ctx.stroke();

      // Gloss highlight strip
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.beginPath();
      ctx.roundRect(-28, -11, 56, 6, 3);
      ctx.fill();

      // Rollbar / windshield
      ctx.strokeStyle = '#4A3F37';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(10, -14);
      ctx.lineTo(18, -28);
      ctx.lineTo(20, -14);
      ctx.stroke();

      // Headlight
      ctx.fillStyle = '#FFE082';
      ctx.beginPath();
      ctx.arc(33, -4, 4, 0, Math.PI * 2);
      ctx.fill();

      // Two spinning wheels
      [-23, 23].forEach((wx) => {
        ctx.save();
        ctx.translate(wx, 10);
        ctx.rotate(st.wheelSpin);
        ctx.fillStyle = '#2B231D';
        ctx.beginPath();
        ctx.arc(0, 0, WHEEL_R, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#DCD2C0';
        ctx.beginPath();
        ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#7D7165';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-5, 0);
        ctx.lineTo(5, 0);
        ctx.stroke();
        ctx.restore();
      });

      ctx.restore();
      ctx.restore();

      frameId = requestAnimationFrame(loop);
    };

    frameId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frameId);
  }, [populateAhead, species]);

  const setGas = (pressed: boolean) => {
    controlsRef.current.gas = pressed;
  };
  const setBrake = (pressed: boolean) => {
    controlsRef.current.brake = pressed;
  };

  return (
    <div className="flex flex-col items-center gap-3.5">
      {/* HUD strip */}
      <div className="bubble-inset flex w-full max-w-[540px] flex-wrap items-center justify-between gap-3 rounded-[22px] px-4 py-2.5 text-sm">
        <div className="flex items-center gap-2">
          <Fuel
            className={`h-4 w-4 ${
              fuel <= 25 ? 'text-[#E04338]' : 'text-[#208964] dark:text-[#4CDCA9]'
            }`}
          />
          <div className="h-3 w-24 overflow-hidden rounded-full bg-black/15 dark:bg-white/10">
            <div
              className={`h-full rounded-full transition-[width] duration-150 ${
                fuel <= 25 ? 'bg-[#F25547]' : 'bg-[#2EB283]'
              }`}
              style={{ width: `${fuel}%` }}
            />
          </div>
          <span className="font-mono text-xs font-semibold tabular-nums text-[#2B231D] dark:text-[#F4EFE6]">
            {fuel}%
          </span>
        </div>

        <div className="flex items-center gap-3 font-mono text-xs font-semibold tabular-nums text-[#2B231D] dark:text-[#F4EFE6]">
          <span>{distance} m</span>
          <span aria-hidden="true" className="text-[#9A8E80]">·</span>
          <span>Récord {best} m</span>
          <span aria-hidden="true" className="text-[#9A8E80]">·</span>
          <span>Bidones {cans}</span>
        </div>
      </div>

      {/* Canvas */}
      <div className="bubble-inset relative w-full max-w-[540px] overflow-hidden rounded-[28px]">
        <canvas
          ref={canvasRef}
          width={LOGICAL_W}
          height={LOGICAL_H}
          className="block h-auto w-full touch-none select-none"
          aria-label="Minijuego de auto por colinas"
        />

        {phase === 'ready' && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/20 p-4 text-center">
            <div className="bubble-card rounded-[28px] px-6 py-5">
              <p className="font-[family-name:var(--font-display)] text-xl font-bold text-[#2B231D] dark:text-[#F4EFE6]">
                Colinas con {petName}
              </p>
              <p className="mt-1 text-xs text-[#6E6257] dark:text-[#A7B0C0]">
                Recoge gasolina roja, evita rocas y no te vuelques
              </p>
              <button
                type="button"
                onClick={() => resetGame(true)}
                className="bubble-btn bubble-btn-amber mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-full px-6 py-2 text-sm font-semibold"
              >
                <Play className="h-4 w-4" />
                <span>Arrancar</span>
              </button>
            </div>
          </div>
        )}

        {phase === 'gameover' && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/35 p-4 text-center">
            <div className="bubble-card w-full max-w-[290px] rounded-[30px] p-6">
              <p className="font-[family-name:var(--font-display)] text-xl font-bold text-[#2B231D] dark:text-[#F4EFE6]">
                {endReason === 'flipped' ? '¡Volcaste!' : '¡Sin gasolina!'}
              </p>
              <p className="mt-1.5 font-mono text-sm tabular-nums text-[#6E6257] dark:text-[#A7B0C0]">
                Distancia: <strong className="text-[#2B231D] dark:text-[#F4EFE6]">{distance} m</strong> · Récord:{' '}
                <strong className="text-[#2B231D] dark:text-[#F4EFE6]">{best} m</strong>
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

      {/* Tactile 2.5D Pedals */}
      <div className="grid w-full max-w-[540px] grid-cols-2 gap-3">
        <button
          type="button"
          onPointerDown={() => setBrake(true)}
          onPointerUp={() => setBrake(false)}
          onPointerLeave={() => setBrake(false)}
          onPointerCancel={() => setBrake(false)}
          disabled={phase !== 'playing'}
          className="bubble-btn bubble-btn-coral flex min-h-[58px] items-center justify-center rounded-[24px] text-base font-bold touch-none select-none disabled:opacity-55"
        >
          Freno / Inclinar
        </button>
        <button
          type="button"
          onPointerDown={() => setGas(true)}
          onPointerUp={() => setGas(false)}
          onPointerLeave={() => setGas(false)}
          onPointerCancel={() => setGas(false)}
          disabled={phase !== 'playing'}
          className="bubble-btn bubble-btn-mint flex min-h-[58px] items-center justify-center rounded-[24px] text-base font-bold touch-none select-none disabled:opacity-55"
        >
          Acelerar
        </button>
      </div>
      <p className="text-xs text-[#6E6257] dark:text-[#A7B0C0]">
        También puedes usar las flechas Izquierda / Derecha o A / D
      </p>
    </div>
  );
}
