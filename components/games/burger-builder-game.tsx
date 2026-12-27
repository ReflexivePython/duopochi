'use client';

import { useCallback, useEffect, useState } from 'react';
import { Heart, LogOut, RotateCcw } from 'lucide-react';
import { motion } from 'motion/react';
import { gameSfx } from '@/lib/games/sound-fx';
import { PetAvatar2D } from './pet-avatar-2d';
import type { PetSpecies } from '@/types/pet';

type IngredientId =
  | 'bun-bottom'
  | 'lettuce'
  | 'tomato'
  | 'patty'
  | 'cheese'
  | 'onion'
  | 'bun-top';

interface IngredientDef {
  id: IngredientId;
  label: string;
  heightClass: string;
  styleClass: string;
}

const INGREDIENTS: IngredientDef[] = [
  {
    id: 'bun-bottom',
    label: 'Pan base',
    heightClass: 'h-5',
    styleClass:
      'rounded-b-[14px] rounded-t-[6px] bg-gradient-to-b from-[#F2C379] to-[#D49746] border-2 border-[#B87D30]',
  },
  {
    id: 'lettuce',
    label: 'Lechuga',
    heightClass: 'h-3.5',
    styleClass:
      'rounded-full bg-gradient-to-b from-[#6ED684] to-[#41B35C] border-2 border-[#2D8B44]',
  },
  {
    id: 'tomato',
    label: 'Tomate',
    heightClass: 'h-3.5',
    styleClass:
      'rounded-[8px] bg-gradient-to-b from-[#FF6B5C] to-[#DE4233] border-2 border-[#B02C20]',
  },
  {
    id: 'patty',
    label: 'Carne',
    heightClass: 'h-5',
    styleClass:
      'rounded-[10px] bg-gradient-to-b from-[#8A5035] to-[#633622] border-2 border-[#472415]',
  },
  {
    id: 'cheese',
    label: 'Queso',
    heightClass: 'h-3',
    styleClass:
      'rounded-[6px] bg-gradient-to-b from-[#FFD859] to-[#F2B11B] border-2 border-[#C78A0A]',
  },
  {
    id: 'onion',
    label: 'Cebolla',
    heightClass: 'h-3',
    styleClass:
      'rounded-full bg-gradient-to-b from-[#EBD6F7] to-[#C99EE3] border-2 border-[#9B6FB8]',
  },
  {
    id: 'bun-top',
    label: 'Pan tapa',
    heightClass: 'h-7',
    styleClass:
      'rounded-t-[26px] rounded-b-[6px] bg-gradient-to-b from-[#F7CD88] to-[#DB9D48] border-2 border-[#B87D30]',
  },
];

const MIDDLE_POOL: IngredientId[] = ['lettuce', 'tomato', 'patty', 'cheese', 'onion'];
const STORAGE_KEY = 'duopochi-burger-best';

function getIngredient(id: IngredientId): IngredientDef {
  return INGREDIENTS.find((item) => item.id === id) ?? INGREDIENTS[0];
}

function generateOrder(completedCount: number): IngredientId[] {
  const middleCount = Math.min(6, 3 + Math.floor(completedCount / 3));
  const middle: IngredientId[] = [];
  for (let i = 0; i < middleCount; i++) {
    const pick = MIDDLE_POOL[Math.floor(Math.random() * MIDDLE_POOL.length)];
    middle.push(pick);
  }
  return ['bun-bottom', ...middle, 'bun-top'];
}

function loadBest(): number {
  try {
    const val = Number(localStorage.getItem(STORAGE_KEY) ?? '0');
    return Number.isFinite(val) ? val : 0;
  } catch {
    return 0;
  }
}

interface BurgerBuilderGameProps {
  species: PetSpecies;
  petName: string;
  onExit: () => void;
}

export function BurgerBuilderGame({ species, petName, onExit }: BurgerBuilderGameProps) {
  const [order, setOrder] = useState<IngredientId[]>(() => [
    'bun-bottom',
    'patty',
    'cheese',
    'lettuce',
    'bun-top',
  ]);
  const [stack, setStack] = useState<IngredientId[]>([]);
  const [served, setServed] = useState(0);
  const [best, setBest] = useState(0);
  const [hearts, setHearts] = useState(3);
  const [feedback, setFeedback] = useState<'none' | 'ok' | 'wrong'>('none');
  const [gameOver, setGameOver] = useState(false);

  useEffect(() => {
    const saved = loadBest();
    queueMicrotask(() => {
      setBest(saved);
      setOrder(generateOrder(0));
    });
  }, []);

  const resetGame = useCallback(() => {
    setOrder(generateOrder(0));
    setStack([]);
    setServed(0);
    setHearts(3);
    setFeedback('none');
    setGameOver(false);
    gameSfx.tap();
  }, []);

  const handlePickIngredient = (id: IngredientId) => {
    if (gameOver || feedback === 'ok') return;

    const expected = order[stack.length];
    if (id !== expected) {
      gameSfx.error();
      setFeedback('wrong');
      const nextHearts = hearts - 1;
      setHearts(nextHearts);
      window.setTimeout(() => setFeedback('none'), 350);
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
      window.setTimeout(() => {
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
              const info = getIngredient(ingId);
              const done = idx < nextNeededIndex;
              const isNext = idx === nextNeededIndex && !gameOver;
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
                    <span>{info.label}</span>
                  </span>
                  <span className={`inline-block h-2.5 w-8 ${info.styleClass}`} />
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
          className="bubble-inset flex min-h-[250px] flex-col items-center justify-end rounded-[28px] p-5 sm:col-span-7"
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
              const info = getIngredient(ingId);
              return (
                <motion.div
                  key={`${idx}-${ingId}`}
                  initial={{ y: -32, opacity: 0, scale: 0.9 }}
                  animate={{ y: 0, opacity: 1, scale: 1 }}
                  transition={{ type: 'spring', stiffness: 460, damping: 24 }}
                  className={`w-full shadow-sm ${info.heightClass} ${info.styleClass}`}
                />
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

      {/* Ingredient Tray */}
      <div className="grid w-full max-w-2xl grid-cols-3 gap-2 sm:grid-cols-7">
        {INGREDIENTS.map((ing) => (
          <button
            key={ing.id}
            type="button"
            disabled={gameOver || feedback === 'ok'}
            onClick={() => handlePickIngredient(ing.id)}
            className="bubble-btn bubble-btn-cream flex min-h-[60px] flex-col items-center justify-center gap-1.5 rounded-[18px] px-2 py-2 text-center disabled:opacity-60"
          >
            <span className={`block h-3 w-10 ${ing.styleClass}`} />
            <span className="text-[11px] font-semibold leading-tight text-[#2B231D] dark:text-[#F4EFE6] whitespace-nowrap">
              {ing.label}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
