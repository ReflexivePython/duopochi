'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Heart, LogOut, RotateCcw } from 'lucide-react';
import { motion } from 'motion/react';
import { gameSfx } from '@/lib/games/sound-fx';
import { PetAvatar2D } from './pet-avatar-2d';
import type { PetSpecies } from '@/types/pet';

type IngredientId = 'bun' | 'lettuce' | 'tomato' | 'patty' | 'cheese' | 'onion';

interface IngredientDef {
  id: IngredientId;
  label: string;
}

const INGREDIENTS: IngredientDef[] = [
  { id: 'bun', label: 'Pan' },
  { id: 'lettuce', label: 'Lechuga' },
  { id: 'tomato', label: 'Tomate' },
  { id: 'patty', label: 'Carne' },
  { id: 'cheese', label: 'Queso' },
  { id: 'onion', label: 'Cebolla' },
];

const MIDDLE_POOL: IngredientId[] = ['lettuce', 'tomato', 'patty', 'cheese', 'onion'];
const STORAGE_KEY = 'duopochi-burger-best';

function getIngredientLabel(id: IngredientId): string {
  return INGREDIENTS.find((item) => item.id === id)?.label ?? id;
}

function generateOrder(completedCount: number): IngredientId[] {
  const middleCount = Math.min(6, 3 + Math.floor(completedCount / 3));
  const middle: IngredientId[] = [];
  for (let i = 0; i < middleCount; i++) {
    const pick = MIDDLE_POOL[Math.floor(Math.random() * MIDDLE_POOL.length)];
    middle.push(pick);
  }
  return ['bun', ...middle, 'bun'];
}

function loadBest(): number {
  try {
    const val = Number(localStorage.getItem(STORAGE_KEY) ?? '0');
    return Number.isFinite(val) ? val : 0;
  } catch {
    return 0;
  }
}

/**
 * Richly textured 2.5D food layer visuals built from layered CSS geometry.
 */
function IngredientArt({
  id,
  bunSide = 'top',
  compact = false,
}: {
  id: IngredientId;
  bunSide?: 'top' | 'bottom';
  compact?: boolean;
}) {
  const widthClass = compact ? 'w-10' : 'w-full';

  if (id === 'bun') {
    if (bunSide === 'bottom') {
      return (
        <div className={`relative ${widthClass} ${compact ? 'h-3' : 'h-6'} select-none`}>
          {/* Toasted cut top rim */}
          <div className="absolute inset-x-0 top-0 h-[36%] rounded-full border border-[#B97D32] bg-gradient-to-b from-[#FCE0A6] to-[#E9B664]" />
          {/* Golden base heel with subtle baked crumb texture */}
          <div className="absolute inset-x-[1px] bottom-0 h-[82%] overflow-hidden rounded-b-[14px] rounded-t-[4px] border-2 border-[#A66E24] bg-gradient-to-b from-[#EAB45C] via-[#D8953E] to-[#BF7B28] shadow-[inset_0_2px_3px_rgba(255,244,210,0.45)]">
            <span className="absolute left-[18%] top-[40%] h-1 w-1 rounded-full bg-[#B06C1E]/55" />
            <span className="absolute left-[46%] top-[56%] h-1 w-1 rounded-full bg-[#B06C1E]/45" />
            <span className="absolute right-[22%] top-[36%] h-1 w-1 rounded-full bg-[#B06C1E]/50" />
          </div>
        </div>
      );
    }

    return (
      <div className={`relative ${widthClass} ${compact ? 'h-4' : 'h-9'} select-none`}>
        <div className="absolute inset-0 overflow-hidden rounded-t-[999px] rounded-b-[6px] border-2 border-[#A66E24] bg-gradient-to-b from-[#FCD68E] via-[#ECA94D] to-[#C87F27] shadow-[inset_0_3px_6px_rgba(255,250,230,0.55),inset_0_-3px_5px_rgba(140,78,15,0.28)]">
          {/* Specular brioche sheen */}
          <div className="absolute left-[12%] top-[12%] h-[34%] w-[42%] -rotate-6 rounded-full bg-white/30 blur-[1px]" />
          {/* Sesame seeds */}
          <span className="absolute left-[22%] top-[28%] h-[3px] w-[5px] -rotate-12 rounded-full bg-[#FFF7DF] shadow-[0_1px_0_rgba(160,100,25,0.4)]" />
          <span className="absolute left-[38%] top-[18%] h-[3px] w-[5px] rotate-6 rounded-full bg-[#FFF7DF] shadow-[0_1px_0_rgba(160,100,25,0.4)]" />
          <span className="absolute left-[56%] top-[26%] h-[3px] w-[5px] rotate-12 rounded-full bg-[#FFF7DF] shadow-[0_1px_0_rgba(160,100,25,0.4)]" />
          <span className="absolute left-[72%] top-[34%] h-[3px] w-[5px] -rotate-12 rounded-full bg-[#FFF7DF] shadow-[0_1px_0_rgba(160,100,25,0.4)]" />
          {!compact && (
            <>
              <span className="absolute left-[30%] top-[48%] h-[3.5px] w-[6px] rotate-12 rounded-full bg-[#FFF7DF] shadow-[0_1px_0_rgba(160,100,25,0.4)]" />
              <span className="absolute left-[48%] top-[42%] h-[3.5px] w-[6px] -rotate-6 rounded-full bg-[#FFF7DF] shadow-[0_1px_0_rgba(160,100,25,0.4)]" />
              <span className="absolute left-[65%] top-[52%] h-[3.5px] w-[6px] rotate-6 rounded-full bg-[#FFF7DF] shadow-[0_1px_0_rgba(160,100,25,0.4)]" />
              <span className="absolute left-[15%] top-[56%] h-[3.5px] w-[5.5px] -rotate-12 rounded-full bg-[#FFF7DF] shadow-[0_1px_0_rgba(160,100,25,0.4)]" />
            </>
          )}
        </div>
      </div>
    );
  }

  if (id === 'lettuce') {
    return (
      <div className={`relative flex items-center justify-center ${widthClass} ${compact ? 'h-3' : 'h-5'} select-none`}>
        {/* Back dark ruffled leaf layer */}
        <div className="flex w-full items-center justify-between -space-x-2">
          {[0, 1, 2, 3, 4].map((i) => (
            <span
              key={i}
              className={`block flex-1 rounded-full border border-[#247D3B] bg-gradient-to-b from-[#7EE691] via-[#4DC466] to-[#2E9847] ${
                compact ? 'h-2.5' : i % 2 === 0 ? 'h-4 translate-y-[2px]' : 'h-4.5 -translate-y-[1px]'
              } shadow-[inset_0_2px_2px_rgba(220,255,220,0.5)]`}
            />
          ))}
        </div>
        {/* Crisp pale center vein highlights */}
        {!compact && (
          <div className="pointer-events-none absolute inset-x-3 top-1/2 flex -translate-y-1/2 justify-around">
            <span className="h-1 w-4 -rotate-6 rounded-full bg-[#C7F7CB]/70" />
            <span className="h-1 w-5 rotate-3 rounded-full bg-[#C7F7CB]/75" />
            <span className="h-1 w-4 -rotate-3 rounded-full bg-[#C7F7CB]/65" />
          </div>
        )}
      </div>
    );
  }

  if (id === 'tomato') {
    return (
      <div
        className={`relative ${widthClass} ${compact ? 'h-2.5' : 'h-4'} overflow-hidden rounded-[9px] border-2 border-[#A62519] bg-gradient-to-b from-[#FF6E61] via-[#E84235] to-[#C22F23] shadow-[inset_0_2px_2px_rgba(255,195,185,0.55)] select-none`}
      >
        {/* Juicy inner pulp band */}
        <div className="absolute inset-x-2 top-[22%] h-[42%] rounded-full bg-[#FF8B7E]/65" />
        {/* Golden seed pockets */}
        <div className="absolute inset-x-3 top-1/2 flex -translate-y-1/2 items-center justify-around">
          <span className="h-[3px] w-[5px] rounded-full bg-[#FFE28A]" />
          <span className="h-[3px] w-[5px] rounded-full bg-[#FFE28A]" />
          <span className="h-[3px] w-[5px] rounded-full bg-[#FFE28A]" />
          {!compact && (
            <>
              <span className="h-[3px] w-[5px] rounded-full bg-[#FFE28A]" />
              <span className="h-[3px] w-[5px] rounded-full bg-[#FFE28A]" />
            </>
          )}
        </div>
      </div>
    );
  }

  if (id === 'patty') {
    return (
      <div
        className={`relative ${widthClass} ${compact ? 'h-3.5' : 'h-6'} overflow-hidden rounded-[11px] border-2 border-[#3E1F12] bg-gradient-to-b from-[#9A593B] via-[#703C25] to-[#4E2818] shadow-[inset_0_2px_3px_rgba(210,145,110,0.35),inset_0_-2px_3px_rgba(30,12,5,0.45)] select-none`}
      >
        {/* Seared grill char marks */}
        <div className="absolute inset-0 flex items-center justify-around px-2">
          <span className={`block rotate-[24deg] rounded-full bg-[#2E150B]/70 ${compact ? 'h-3 w-1' : 'h-7 w-1.5'}`} />
          <span className={`block rotate-[24deg] rounded-full bg-[#2E150B]/70 ${compact ? 'h-3 w-1' : 'h-7 w-1.5'}`} />
          <span className={`block rotate-[24deg] rounded-full bg-[#2E150B]/70 ${compact ? 'h-3 w-1' : 'h-7 w-1.5'}`} />
          {!compact && (
            <span className="block h-7 w-1.5 rotate-[24deg] rounded-full bg-[#2E150B]/70" />
          )}
        </div>
        {/* Savory seared speckles */}
        <span className="absolute left-[14%] top-[28%] h-1 w-1 rounded-full bg-[#B57252]/60" />
        <span className="absolute right-[18%] bottom-[24%] h-1 w-1 rounded-full bg-[#2B1309]/55" />
      </div>
    );
  }

  if (id === 'cheese') {
    return (
      <div className={`relative ${widthClass} ${compact ? 'h-3' : 'h-4'} select-none`}>
        <div className="h-[72%] w-full rounded-[5px] border-2 border-[#C48208] bg-gradient-to-b from-[#FFE36E] via-[#FFC52E] to-[#E69D0B] shadow-[inset_0_2px_2px_rgba(255,252,215,0.6)]" />
        {/* Melted cheddar drips */}
        <span
          className={`absolute left-[16%] top-[46%] rounded-b-full border-x-2 border-b-2 border-[#C48208] bg-gradient-to-b from-[#FFC52E] to-[#E69D0B] ${
            compact ? 'h-1.5 w-2' : 'h-3.5 w-4'
          }`}
        />
        <span
          className={`absolute left-[54%] top-[48%] rounded-b-full border-x-2 border-b-2 border-[#C48208] bg-gradient-to-b from-[#FFC52E] to-[#E69D0B] ${
            compact ? 'h-2 w-2.5' : 'h-4 w-5'
          }`}
        />
        {!compact && (
          <span className="absolute right-[12%] top-[46%] h-2.5 w-3.5 rounded-b-full border-x-2 border-b-2 border-[#C48208] bg-gradient-to-b from-[#FFC52E] to-[#E69D0B]" />
        )}
      </div>
    );
  }

  // onion: layered translucent purple onion rings
  return (
    <div
      className={`relative flex items-center justify-center -space-x-2 ${widthClass} ${compact ? 'h-2.5' : 'h-4'} select-none`}
    >
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className={`block flex-1 rounded-full border-2 border-[#8E4BA3] bg-gradient-to-b from-[#F5E1FF] via-[#E4C2F5] to-[#C88CE0] ${
            compact ? 'h-2.5' : 'h-3.5'
          } shadow-[inset_0_0_0_2px_rgba(255,248,255,0.85)]`}
        />
      ))}
    </div>
  );
}

interface BurgerBuilderGameProps {
  species: PetSpecies;
  petName: string;
  onExit: () => void;
}

export function BurgerBuilderGame({ species, petName, onExit }: BurgerBuilderGameProps) {
  const [order, setOrder] = useState<IngredientId[]>(() => [
    'bun',
    'patty',
    'cheese',
    'lettuce',
    'bun',
  ]);
  const [stack, setStack] = useState<IngredientId[]>([]);
  const [served, setServed] = useState(0);
  const [best, setBest] = useState(0);
  const [hearts, setHearts] = useState(3);
  const [feedback, setFeedback] = useState<'none' | 'ok' | 'wrong'>('none');
  const [gameOver, setGameOver] = useState(false);
  const timerRef = useRef<number | null>(null);

  const clearPendingTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => {
    const saved = loadBest();
    queueMicrotask(() => {
      setBest(saved);
      setOrder(generateOrder(0));
    });
    return () => clearPendingTimer();
  }, [clearPendingTimer]);

  const resetGame = useCallback(() => {
    clearPendingTimer();
    setOrder(generateOrder(0));
    setStack([]);
    setServed(0);
    setHearts(3);
    setFeedback('none');
    setGameOver(false);
    gameSfx.tap();
  }, [clearPendingTimer]);

  const handlePickIngredient = (id: IngredientId) => {
    if (gameOver || feedback === 'ok') return;

    const expected = order[stack.length];
    if (id !== expected) {
      gameSfx.error();
      setFeedback('wrong');
      const nextHearts = hearts - 1;
      setHearts(nextHearts);
      clearPendingTimer();
      timerRef.current = window.setTimeout(() => setFeedback('none'), 350);
      if (nextHearts <= 0) {
        setGameOver(true);
        if (served > best) {
          setBest(served);
          try {
            localStorage.setItem(STORAGE_KEY, String(served));
          } catch {
            // ignore
          }
        }
      }
      return;
    }

    const nextStack = [...stack, id];
    setStack(nextStack);
    gameSfx.layer(nextStack.length);

    if (nextStack.length === order.length) {
      const nextServed = served + 1;
      setServed(nextServed);
      setFeedback('ok');
      gameSfx.win();
      if (nextServed > best) {
        setBest(nextServed);
        try {
          localStorage.setItem(STORAGE_KEY, String(nextServed));
        } catch {
          // ignore
        }
      }
      clearPendingTimer();
      timerRef.current = window.setTimeout(() => {
        setStack([]);
        setOrder(generateOrder(nextServed));
        setFeedback('none');
      }, 650);
    }
  };

  const nextNeededIndex = stack.length;

  return (
    <div className="flex flex-col items-center gap-4">
      {/* HUD strip */}
      <div className="bubble-inset flex w-full max-w-2xl items-center justify-between rounded-[22px] px-4 py-2.5 text-sm">
        <div className="flex items-center gap-1" aria-label={`Vidas: ${hearts} de 3`}>
          {[0, 1, 2].map((i) => (
            <Heart
              key={i}
              className={`h-4 w-4 ${
                i < hearts
                  ? 'fill-[#F26B5B] text-[#F26B5B]'
                  : 'text-[#CFC6B8] dark:text-[#444E63]'
              }`}
            />
          ))}
        </div>
        <div className="flex items-center gap-3 font-mono text-xs font-semibold tabular-nums text-[#2B231D] dark:text-[#F4EFE6]">
          <span>Servidas: {served}</span>
          <span aria-hidden="true" className="text-[#9A8E80]">·</span>
          <span>Récord: {best}</span>
        </div>
      </div>

      {/* Main Split: Customer Order + Building Plate */}
      <div className="relative grid w-full max-w-2xl grid-cols-1 gap-4 sm:grid-cols-12">
        {/* Left: Customer Pet & Target Order */}
        <div className="bubble-inset flex flex-col items-center rounded-[28px] p-4 sm:col-span-5">
          <div className="flex items-center gap-2.5">
            <PetAvatar2D species={species} size={46} />
            <div className="leading-tight">
              <span className="block text-sm font-bold text-[#2B231D] dark:text-[#F4EFE6]">
                {petName}
              </span>
              <span className="text-xs text-[#6E6257] dark:text-[#A7B0C0]">
                Pedido (de abajo arriba)
              </span>
            </div>
          </div>

          <ul className="mt-3 flex w-full flex-col-reverse gap-1.5">
            {order.map((ingId, idx) => {
              const done = idx < nextNeededIndex;
              const isNext = idx === nextNeededIndex && !gameOver;
              const bunSide = idx === 0 ? 'bottom' : 'top';
              return (
                <li
                  key={`${idx}-${ingId}`}
                  className={`flex items-center justify-between gap-2 rounded-[12px] px-2.5 py-1.5 text-xs font-semibold transition-opacity ${
                    done
                      ? 'bg-[#2EB283]/15 text-[#1F9169] line-through dark:text-[#4CDCA9]'
                      : isNext
                        ? 'bg-white shadow-sm ring-2 ring-[#F26B5B] text-[#2B231D] dark:bg-[#2A3244] dark:text-[#F4EFE6]'
                        : 'text-[#6E6257] dark:text-[#A7B0C0]'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span className="font-mono text-[10px] opacity-70">{idx + 1}</span>
                    <span>{getIngredientLabel(ingId)}</span>
                  </span>
                  <IngredientArt id={ingId} bunSide={bunSide} compact />
                </li>
              );
            })}
          </ul>
        </div>

        {/* Right: Stacking Plate */}
        <motion.div
          animate={
            feedback === 'wrong'
              ? { x: [0, -8, 8, -6, 6, 0] }
              : { x: 0 }
          }
          transition={{ duration: 0.3 }}
          className="bubble-inset flex min-h-[260px] flex-col items-center justify-end rounded-[28px] p-5 sm:col-span-7"
        >
          {feedback === 'ok' && (
            <motion.p
              initial={{ scale: 0.7, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="mb-auto font-[family-name:var(--font-display)] text-lg font-bold text-[#1F9169] dark:text-[#4CDCA9]"
            >
              ¡Deliciosa!
            </motion.p>
          )}
          {feedback === 'wrong' && (
            <p className="mb-auto text-sm font-semibold text-[#C84839] dark:text-[#FF8A7A]">
              Ese ingrediente no sigue en el pedido
            </p>
          )}

          <div className="flex w-44 flex-col-reverse items-center gap-0.5">
            {stack.map((ingId, idx) => {
              const bunSide = idx === 0 ? 'bottom' : 'top';
              return (
                <motion.div
                  key={`${idx}-${ingId}`}
                  initial={{ y: -32, opacity: 0, scale: 0.9 }}
                  animate={{ y: 0, opacity: 1, scale: 1 }}
                  transition={{ type: 'spring', stiffness: 460, damping: 24 }}
                  className="w-full"
                >
                  <IngredientArt id={ingId} bunSide={bunSide} />
                </motion.div>
              );
            })}
          </div>
          {/* 2.5D Plate */}
          <div className="mt-1 h-4 w-56 rounded-full border-2 border-[#D4CBB8] bg-gradient-to-b from-[#FFFFFF] to-[#EAE2D4] shadow-md dark:border-[#49556F] dark:from-[#374157] dark:to-[#242B3A]" />
        </motion.div>

        {gameOver && (
          <div className="absolute inset-0 flex items-center justify-center rounded-[28px] bg-black/35 p-4 text-center">
            <div className="bubble-card w-full max-w-[280px] rounded-[30px] p-6">
              <p className="font-[family-name:var(--font-display)] text-xl font-bold text-[#2B231D] dark:text-[#F4EFE6]">
                ¡Servicio terminado!
              </p>
              <p className="mt-1.5 font-mono text-sm tabular-nums text-[#6E6257] dark:text-[#A7B0C0]">
                Servidas: <strong className="text-[#2B231D] dark:text-[#F4EFE6]">{served}</strong> · Récord:{' '}
                <strong className="text-[#2B231D] dark:text-[#F4EFE6]">{best}</strong>
              </p>
              <div className="mt-5 flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={resetGame}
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

      {/* Ingredient Tray (single unified Pan + 5 fillings) */}
      <div className="grid w-full max-w-2xl grid-cols-3 gap-2 sm:grid-cols-6">
        {INGREDIENTS.map((ing) => (
          <button
            key={ing.id}
            type="button"
            disabled={gameOver || feedback === 'ok'}
            onClick={() => handlePickIngredient(ing.id)}
            className="bubble-btn bubble-btn-cream flex min-h-[64px] flex-col items-center justify-center gap-1.5 rounded-[18px] px-2 py-2 text-center disabled:opacity-60"
          >
            <IngredientArt id={ing.id} bunSide="top" compact />
            <span className="text-[11px] font-semibold leading-tight text-[#2B231D] dark:text-[#F4EFE6] whitespace-nowrap">
              {ing.label}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
