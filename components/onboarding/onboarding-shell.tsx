'use client';

import { useState } from 'react';
import { HeartHandshake } from 'lucide-react';
import { CreatePetCard } from './create-pet-card';
import { JoinPetForm } from './join-pet-form';
import { PetStage3D } from '@/components/pet/pet-stage-3d';
import { PWAInstallButton } from '@/components/pwa/install-banner';
import { ThemeToggle } from '@/components/theme/theme-toggle';
import { SoundToggle } from '@/components/theme/sound-toggle';
import { gameSfx, petSfx } from '@/lib/games/sound-fx';
import { useAnonymousAuth } from '@/hooks/use-anonymous-auth';
import type { PetActionType, PetSpecies } from '@/types/pet';

interface OnboardingShellProps {
  supabaseConfigured: boolean;
}

export function OnboardingShell({ supabaseConfigured }: OnboardingShellProps) {
  useAnonymousAuth();
  const [mode, setMode] = useState<'create' | 'join'>('create');
  const [previewSpecies, setPreviewSpecies] = useState<PetSpecies>('mochi');
  const [previewAction, setPreviewAction] = useState<PetActionType | null>(null);
  const [previewTrigger, setPreviewTrigger] = useState(0);

  const handlePreviewTap = () => {
    petSfx.pet();
    setPreviewAction('pet');
    setPreviewTrigger((n) => n + 1);
  };

  return (
    <div className="min-h-screen bg-[#F6F3EC] text-[#2B231D] dark:bg-[#151922] dark:text-[#F4EFE6]">
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-5 sm:px-8">
        <span className="font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight whitespace-nowrap shrink-0">
          DuoPochi
        </span>
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#6E6257] dark:text-[#A7B0C0]">
          <span className="whitespace-nowrap shrink-0">Mascota 3D compartida</span>
          <span aria-hidden="true">·</span>
          <span className="whitespace-nowrap shrink-0">Sincronización en vivo</span>
        </nav>
        <div className="flex items-center gap-2.5 shrink-0">
          <SoundToggle />
          <ThemeToggle />
          <PWAInstallButton />
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-12 pt-2 sm:px-8">
        <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
          {/* Columna izquierda: Escenario 3D interactivo */}
          <section className="bubble-card flex flex-col justify-between rounded-[36px] p-5 sm:p-7 lg:col-span-7">
            <div>
              <p className="text-xs font-medium text-[#6E6257] dark:text-[#A7B0C0]">
                Regalo compartido · 2 cuidadores en tiempo real
              </p>
              <h1 className="mt-2 max-w-xl text-balance font-[family-name:var(--font-display)] text-3xl font-bold leading-tight text-[#2B231D] dark:text-[#F4EFE6] sm:text-4xl">
                Cuiden juntos una mascota 3D desde cualquier lugar
              </h1>
              <p className="mt-2 max-w-lg text-sm leading-relaxed text-[#6E6257] dark:text-[#A7B0C0] sm:text-base">
                Creen una sala con código único, aliméntenla, jueguen con ella y vean en vivo cuando su pareja entra a saludar.
              </p>
            </div>

            <div className="bubble-inset relative mt-5 h-[290px] w-full overflow-hidden rounded-[28px] sm:h-[360px]">
              <PetStage3D
                species={previewSpecies}
                mood="radiant"
                activeAction={previewAction}
                actionTriggerId={previewTrigger}
                onPetTap={handlePreviewTap}
              />
            </div>

            <p className="mt-3 text-center text-xs text-[#6E6257] dark:text-[#A7B0C0]">
              Arrastra para girar la escena 3D o toca la mascota para saludarla
            </p>
          </section>

          {/* Columna derecha: Flujo de creación o unión en burbujas 2.5D */}
          <section className="bubble-card flex flex-col justify-between rounded-[36px] p-5 sm:p-7 lg:col-span-5">
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold text-[#2B231D] dark:text-[#F4EFE6]">
                <HeartHandshake className="h-5 w-5 text-[#F26B5B]" />
                <span>Empezar sin registro</span>
              </div>

              <div className="bubble-inset mt-4 grid grid-cols-2 gap-2 rounded-full p-1.5">
                <button
                  type="button"
                  onClick={() => {
                    gameSfx.tap();
                    setMode('create');
                  }}
                  className={`min-h-[44px] rounded-full px-3 text-sm font-semibold whitespace-nowrap transition-all ${
                    mode === 'create'
                      ? 'bubble-btn bubble-btn-cream text-[#2B231D] dark:text-[#F4EFE6]'
                      : 'text-[#6E6257] hover:text-[#2B231D] dark:text-[#A7B0C0] dark:hover:text-[#F4EFE6]'
                  }`}
                >
                  Crear nueva mascota
                </button>
                <button
                  type="button"
                  onClick={() => {
                    gameSfx.tap();
                    setMode('join');
                  }}
                  className={`min-h-[44px] rounded-full px-3 text-sm font-semibold whitespace-nowrap transition-all ${
                    mode === 'join'
                      ? 'bubble-btn bubble-btn-cream text-[#2B231D] dark:text-[#F4EFE6]'
                      : 'text-[#6E6257] hover:text-[#2B231D] dark:text-[#A7B0C0] dark:hover:text-[#F4EFE6]'
                  }`}
                >
                  Unirse con código
                </button>
              </div>

              <div className="mt-6">
                {mode === 'create' ? (
                  <CreatePetCard
                    species={previewSpecies}
                    onSpeciesChange={setPreviewSpecies}
                    disabled={!supabaseConfigured}
                  />
                ) : (
                  <JoinPetForm disabled={!supabaseConfigured} />
                )}
              </div>
            </div>

            {!supabaseConfigured && (
              <div className="mt-6 rounded-[24px] border-2 border-[#E4DCCD] bg-[#FAF5EB] p-4 text-xs leading-relaxed text-[#5C5046] dark:border-[#323B4E] dark:bg-[#191F2C] dark:text-[#A7B0C0]">
                <p className="font-semibold text-[#2B231D] dark:text-[#F4EFE6]">
                  Conecta tu proyecto de Supabase para activar salas en vivo
                </p>
                <p className="mt-1">
                  Agrega <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code> y{' '}
                  <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> en tus variables de entorno, activa{' '}
                  <strong>Anonymous Sign-Ins</strong> y ejecuta{' '}
                  <code className="font-mono">supabase/migrations/001_initial_schema.sql</code>.
                </p>
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
