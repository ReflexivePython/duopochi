'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Bot, Circle, RotateCcw, LogOut, SlidersHorizontal, X as XIcon } from 'lucide-react';
import { motion } from 'motion/react';
import { gameSfx } from '@/lib/games/sound-fx';
import { PetAvatar2D } from './pet-avatar-2d';
import type { PetSpecies } from '@/types/pet';

type Cell = 'X' | 'O' | null;
type RoundResult = 'win' | 'loss' | 'draw' | null;
type Difficulty = 'easy' | 'medium' | 'hard';

const DIFFICULTY_META: Record<
  Difficulty,
  { label: string; description: string; btnClass: string }
> = {
  easy: {
    label: 'Fácil',
    description: 'Bot distraído y relajado',
    btnClass: 'bubble-btn-mint',
  },
  medium: {
    label: 'Medio',
    description: 'Reto equilibrado y divertido',
    btnClass: 'bubble-btn-amber',
  },
  hard: {
    label: 'Difícil',
    description: 'Bot estratégico y preciso',
    btnClass: 'bubble-btn-coral',
  },
};

const WIN_LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

function checkWinner(board: Cell[]): { winner: 'X' | 'O' | 'draw' | null; line: number[] | null } {
  for (const line of WIN_LINES) {
    const [a, b, c] = line;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a], line };
    }
  }
  if (board.every((cell) => cell !== null)) {
    return { winner: 'draw', line: null };
  }
  return { winner: null, line: null };
}

function findImmediateMove(board: Cell[], mark: 'X' | 'O', empty: number[]): number {
  for (const idx of empty) {
    const copy = [...board];
    copy[idx] = mark;
    if (checkWinner(copy).winner === mark) return idx;
  }
  return -1;
}

function chooseBotMove(board: Cell[], difficulty: Difficulty): number {
  const empty = board
    .map((val, idx) => (val === null ? idx : -1))
    .filter((idx) => idx !== -1);
  if (empty.length === 0) return -1;

  const pickRandom = () => empty[Math.floor(Math.random() * empty.length)];
  const winMove = findImmediateMove(board, 'O', empty);
  const blockMove = findImmediateMove(board, 'X', empty);

  if (difficulty === 'easy') {
    // Relaxed bot: often overlooks wins, blocks, and strategic tiles
    if (winMove !== -1 && Math.random() < 0.45) return winMove;
    if (blockMove !== -1 && Math.random() < 0.3) return blockMove;
    return pickRandom();
  }

  if (difficulty === 'medium') {
    // Fair, balanced bot
    if (winMove !== -1 && Math.random() < 0.85) return winMove;
    if (blockMove !== -1 && Math.random() < 0.6) return blockMove;
    if (Math.random() < 0.45) return pickRandom();
    if (board[4] === null) return 4;
    const corners = [0, 2, 6, 8].filter((idx) => board[idx] === null);
    if (corners.length > 0) return corners[Math.floor(Math.random() * corners.length)];
    return pickRandom();
  }

  // Hard: preserves the original smart strategic logic without random slips
  if (winMove !== -1) return winMove;
  if (blockMove !== -1) return blockMove;
  if (board[4] === null) return 4;
  const corners = [0, 2, 6, 8].filter((idx) => board[idx] === null);
  if (corners.length > 0) return corners[Math.floor(Math.random() * corners.length)];
  return pickRandom();
}

interface TicTacToeGameProps {
  species: PetSpecies;
  petName: string;
  onExit: () => void;
}

export function TicTacToeGame({ species, petName, onExit }: TicTacToeGameProps) {
  const [difficulty, setDifficulty] = useState<Difficulty | null>(null);
  const [board, setBoard] = useState<Cell[]>(Array(9).fill(null));
  const [isPlayerTurn, setIsPlayerTurn] = useState(true);
  const [winningLine, setWinningLine] = useState<number[] | null>(null);
  const [result, setResult] = useState<RoundResult>(null);
  const [scores, setScores] = useState({ wins: 0, draws: 0, losses: 0 });
  const botTimerRef = useRef<number | null>(null);

  const clearBotTimer = useCallback(() => {
    if (botTimerRef.current !== null) {
      window.clearTimeout(botTimerRef.current);
      botTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => clearBotTimer();
  }, [clearBotTimer]);

  const finishRound = useCallback((winner: 'X' | 'O' | 'draw', line: number[] | null) => {
    setWinningLine(line);
    if (winner === 'X') {
      setResult('win');
      setScores((s) => ({ ...s, wins: s.wins + 1 }));
      gameSfx.win();
    } else if (winner === 'O') {
      setResult('loss');
      setScores((s) => ({ ...s, losses: s.losses + 1 }));
      gameSfx.error();
    } else {
      setResult('draw');
      setScores((s) => ({ ...s, draws: s.draws + 1 }));
      gameSfx.score();
    }
  }, []);

  const handleSelectDifficulty = (level: Difficulty) => {
    clearBotTimer();
    gameSfx.tap();
    setDifficulty(level);
    setBoard(Array(9).fill(null));
    setWinningLine(null);
    setResult(null);
    setIsPlayerTurn(true);
  };

  const handleChangeDifficulty = () => {
    clearBotTimer();
    gameSfx.tap();
    setDifficulty(null);
    setBoard(Array(9).fill(null));
    setWinningLine(null);
    setResult(null);
    setIsPlayerTurn(true);
  };

  const handleCellClick = (index: number) => {
    if (!difficulty || !isPlayerTurn || result || board[index] !== null) return;

    const next = [...board];
    next[index] = 'X';
    setBoard(next);
    gameSfx.tap();

    const check = checkWinner(next);
    if (check.winner) {
      finishRound(check.winner, check.line);
      return;
    }

    setIsPlayerTurn(false);
    botTimerRef.current = window.setTimeout(() => {
      const move = chooseBotMove(next, difficulty);
      if (move === -1) return;
      const botBoard = [...next];
      botBoard[move] = 'O';
      setBoard(botBoard);
      gameSfx.tap();

      const botCheck = checkWinner(botBoard);
      if (botCheck.winner) {
        finishRound(botCheck.winner, botCheck.line);
      } else {
        setIsPlayerTurn(true);
      }
    }, 440);
  };

  const resetRound = () => {
    clearBotTimer();
    setBoard(Array(9).fill(null));
    setWinningLine(null);
    setResult(null);
    setIsPlayerTurn(true);
    gameSfx.tap();
  };

  if (!difficulty) {
    return (
      <div className="flex flex-col items-center gap-5 py-2">
        <div className="flex items-center gap-3 text-center">
          <PetAvatar2D species={species} size={46} />
          <div className="text-left">
            <h3 className="font-[family-name:var(--font-display)] text-lg font-bold text-[#2B231D] dark:text-[#F4EFE6]">
              Elige la dificultad
            </h3>
            <p className="text-xs text-[#6E6257] dark:text-[#A7B0C0]">
              Selecciona qué tan listo jugará el bot contra ti
            </p>
          </div>
        </div>

        <div className="grid w-full max-w-md grid-cols-1 gap-3 sm:grid-cols-3">
          {(['easy', 'medium', 'hard'] as Difficulty[]).map((level) => {
            const meta = DIFFICULTY_META[level];
            return (
              <button
                key={level}
                type="button"
                onClick={() => handleSelectDifficulty(level)}
                className={`bubble-btn ${meta.btnClass} flex min-h-[88px] flex-col items-center justify-center gap-1 rounded-[24px] px-4 py-3 text-center`}
              >
                <span className="font-[family-name:var(--font-display)] text-lg font-bold">
                  {meta.label}
                </span>
                <span className="text-[11px] font-medium opacity-90 leading-tight">
                  {meta.description}
                </span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onExit}
          className="bubble-btn bubble-btn-cream inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 text-sm font-semibold"
        >
          <LogOut className="h-4 w-4" />
          <span>Salir</span>
        </button>
      </div>
    );
  }

  const turnText = result
    ? result === 'win'
      ? `¡Ganaste con ${petName}!`
      : result === 'loss'
        ? 'Ganó el Bot'
        : '¡Empate!'
    : isPlayerTurn
      ? 'Tu turno'
      : 'Turno del Bot...';

  return (
    <div className="flex flex-col items-center gap-4">
      {/* Scoreboard strip */}
      <div className="bubble-inset flex w-full max-w-md items-center justify-between gap-2 rounded-[24px] px-4 py-3 text-sm">
        <div className="flex items-center gap-2">
          <PetAvatar2D species={species} size={30} />
          <div className="leading-tight">
            <span className="block text-[11px] font-medium text-[#6E6257] dark:text-[#A7B0C0]">
              Tú
            </span>
            <span className="font-mono font-bold tabular-nums text-[#2B231D] dark:text-[#F4EFE6]">
              {scores.wins}
            </span>
          </div>
        </div>

        <div className="text-center leading-tight">
          <span className="block text-[11px] font-medium text-[#6E6257] dark:text-[#A7B0C0]">
            Empates
          </span>
          <span className="font-mono font-bold tabular-nums text-[#2B231D] dark:text-[#F4EFE6]">
            {scores.draws}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div className="text-right leading-tight">
            <span className="block text-[11px] font-medium text-[#6E6257] dark:text-[#A7B0C0]">
              Bot · {DIFFICULTY_META[difficulty].label}
            </span>
            <span className="font-mono font-bold tabular-nums text-[#2B231D] dark:text-[#F4EFE6]">
              {scores.losses}
            </span>
          </div>
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#4588E0]/15 text-[#2D67B8] dark:text-[#7BB4FF]">
            <Bot className="h-4 w-4" />
          </div>
        </div>
      </div>

      {/* Turn text + level switch */}
      <div className="flex w-full max-w-[330px] items-center justify-between gap-2">
        <p className="text-sm font-semibold text-[#2B231D] dark:text-[#F4EFE6]">{turnText}</p>
        <button
          type="button"
          onClick={handleChangeDifficulty}
          className="bubble-btn bubble-btn-cream inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3 text-xs font-semibold whitespace-nowrap"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          <span>Dificultad</span>
        </button>
      </div>

      {/* 2.5D Bubble Board */}
      <div className="bubble-inset grid w-full max-w-[330px] grid-cols-3 gap-3 rounded-[30px] p-4">
        {board.map((cell, idx) => {
          const isWinCell = winningLine?.includes(idx);
          const btnStyle = isWinCell
            ? cell === 'X'
              ? 'bubble-btn-coral'
              : 'bubble-btn-sky'
            : 'bubble-btn-cream';

          return (
            <button
              key={idx}
              type="button"
              onClick={() => handleCellClick(idx)}
              disabled={cell !== null || Boolean(result) || !isPlayerTurn}
              aria-label={`Casilla ${idx + 1}${cell ? `, ocupada por ${cell}` : ''}`}
              className={`bubble-btn ${btnStyle} flex aspect-square min-h-[76px] items-center justify-center rounded-[22px] disabled:cursor-default`}
            >
              {cell === 'X' && (
                <motion.span
                  initial={{ scale: 0.4, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: 'spring', stiffness: 460, damping: 24 }}
                >
                  <XIcon
                    className={`h-10 w-10 stroke-[3.2] ${
                      isWinCell ? 'text-white' : 'text-[#F26B5B]'
                    }`}
                  />
                </motion.span>
              )}
              {cell === 'O' && (
                <motion.span
                  initial={{ scale: 0.4, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: 'spring', stiffness: 460, damping: 24 }}
                >
                  <Circle
                    className={`h-9 w-9 stroke-[3.2] ${
                      isWinCell ? 'text-white' : 'text-[#4588E0]'
                    }`}
                  />
                </motion.span>
              )}
            </button>
          );
        })}
      </div>

      {/* Round end or persistent actions */}
      <div className="flex w-full max-w-[330px] items-center gap-3">
        <button
          type="button"
          onClick={resetRound}
          className={`bubble-btn flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold whitespace-nowrap ${
            result ? 'bubble-btn-coral' : 'bubble-btn-cream'
          }`}
        >
          <RotateCcw className="h-4 w-4" />
          <span>{result ? 'Repetir' : 'Reiniciar'}</span>
        </button>
        <button
          type="button"
          onClick={onExit}
          className="bubble-btn bubble-btn-cream flex min-h-[48px] items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold whitespace-nowrap"
        >
          <LogOut className="h-4 w-4" />
          <span>Salir</span>
        </button>
      </div>
    </div>
  );
}
