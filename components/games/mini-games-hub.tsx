'use client';

import { useState } from 'react';
import { ArrowLeft, Car, Feather, Grid3X3, UtensilsCrossed, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { gameSfx } from '@/lib/games/sound-fx';
import { PetAvatar2D } from './pet-avatar-2d';
import { TicTacToeGame } from './tic-tac-toe-game';
import { FlappyPetGame } from './flappy-pet-game';
import { HillClimbGame } from './hill-climb-game';
import { BurgerBuilderGame } from './burger-builder-game';
import type { PetSpecies } from '@/types/pet';

type MiniGameId = 'tictactoe' | 'flappy' | 'hillclimb' | 'burger';

interface MiniGamesHubProps {
  open: boolean;
  species: PetSpecies;
  petName: string;
  onClose: () => void;
}

const GAME_CATALOG: Array<{
  id: MiniGameId;
  title: string;
  subtitle: string;
  icon: typeof Grid3X3;
  btnClass: string;
  accentBg: string;
  accentText: string;
}> = [
  {
    id: 'tictactoe',
    title: 'Tres en Raya',
    subtitle: 'Reta al Bot en rondas infinitas',
    icon: Grid3X3,
    btnClass: 'bubble-btn-coral',
    accentBg: 'bg-[#F26B5B]/15',
    accentText: 'text-[#D95344] dark:text-[#FF8C7E]',
  },
  {
    id: 'flappy',
    title: 'Flappy Mascota',
    subtitle: 'Esquiva tubos volando con tu mascota',
    icon: Feather,
    btnClass: 'bubble-btn-mint',
    accentBg: 'bg-[#2EB283]/15',
    accentText: 'text-[#1F9169] dark:text-[#4CDCA9]',
  },
  {
    id: 'hillclimb',
    title: 'Colinas 2.5D',
    subtitle: 'Recoge gasolina y supera rocas sin volcar',
    icon: Car,
    btnClass: 'bubble-btn-amber',
    accentBg: 'bg-[#F5A01D]/18',
    accentText: 'text-[#C77E0B] dark:text-[#FFBA4D]',
  },
  {
    id: 'burger',
    title: 'Chef de Hamburguesas',
    subtitle: 'Arma cada pedido capa por capa',
    icon: UtensilsCrossed,
    btnClass: 'bubble-btn-sky',
    accentBg: 'bg-[#4588E0]/15',
    accentText: 'text-[#2D67B8] dark:text-[#7BB4FF]',
  },
];

export function MiniGamesHub({ open, species, petName, onClose }: MiniGamesHubProps) {
  const [selectedGame, setSelectedGame] = useState<MiniGameId | null>(null);

  const handleCloseAll = () => {
    gameSfx.tap();
    setSelectedGame(null);
    onClose();
  };

  const handleBackToMenu = () => {
    gameSfx.tap();
    setSelectedGame(null);
  };

  const activeMeta = GAME_CATALOG.find((g) => g.id === selectedGame);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Minijuegos con tu mascota"
        >
          <motion.div
            initial={{ scale: 0.94, y: 14, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.95, y: 10, opacity: 0 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="bubble-card flex max-h-[94vh] w-full max-w-3xl flex-col overflow-hidden rounded-[36px]"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-4 border-b border-[#EAE2D4] px-5 py-4 dark:border-[#2D3548] sm:px-7">
              <div className="flex min-w-0 items-center gap-3">
                {selectedGame ? (
                  <button
                    type="button"
                    onClick={handleBackToMenu}
                    className="bubble-btn bubble-btn-cream inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold whitespace-nowrap shrink-0"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    <span>Juegos</span>
                  </button>
                ) : (
                  <PetAvatar2D species={species} size={40} className="shrink-0" />
                )}
                <div className="min-w-0">
                  <h2 className="truncate font-[family-name:var(--font-display)] text-xl font-bold text-[#2B231D] dark:text-[#F4EFE6]">
                    {activeMeta ? activeMeta.title : `Minijuegos con ${petName}`}
                  </h2>
                  {!selectedGame && (
                    <p className="truncate text-xs text-[#6E6257] dark:text-[#A7B0C0]">
                      Elige un juego infinito para jugar solo o contra el bot
                    </p>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={handleCloseAll}
                className="bubble-btn bubble-btn-cream flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full"
                aria-label="Salir de minijuegos"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Body */}
            <div className="overflow-y-auto p-5 sm:p-7">
              {!selectedGame ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {GAME_CATALOG.map((game) => {
                    const Icon = game.icon;
                    return (
                      <div
                        key={game.id}
                        className="bubble-inset flex flex-col justify-between gap-4 rounded-[28px] p-5"
                      >
                        <div className="flex items-start gap-3.5">
                          <div
                            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-[18px] ${game.accentBg} ${game.accentText}`}
                          >
                            <Icon className="h-6 w-6" />
                          </div>
                          <div>
                            <h3 className="font-[family-name:var(--font-display)] text-lg font-bold text-[#2B231D] dark:text-[#F4EFE6]">
                              {game.title}
                            </h3>
                            <p className="mt-0.5 text-sm text-[#6E6257] dark:text-[#A7B0C0]">
                              {game.subtitle}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            gameSfx.tap();
                            setSelectedGame(game.id);
                          }}
                          className={`bubble-btn ${game.btnClass} min-h-[46px] w-full rounded-full px-5 py-2.5 text-sm font-semibold whitespace-nowrap`}
                        >
                          Jugar
                        </button>
                      </div>
                    );
                  })}
                </div>
              ) : selectedGame === 'tictactoe' ? (
                <TicTacToeGame species={species} petName={petName} onExit={handleCloseAll} />
              ) : selectedGame === 'flappy' ? (
                <FlappyPetGame species={species} petName={petName} onExit={handleCloseAll} />
              ) : selectedGame === 'hillclimb' ? (
                <HillClimbGame species={species} petName={petName} onExit={handleCloseAll} />
              ) : (
                <BurgerBuilderGame species={species} petName={petName} onExit={handleCloseAll} />
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
