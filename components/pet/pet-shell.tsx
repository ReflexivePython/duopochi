'use client';

import { useCallback, useState, useTransition } from 'react';
import { WifiOff } from 'lucide-react';
import { performPetActionAction } from '@/app/actions/pet';
import { MOOD_LABELS, applyActionToStats, calculateDecayedStats } from '@/lib/pet/decay';
import { usePetDecay } from '@/hooks/use-pet-decay';
import { usePetPresence } from '@/hooks/use-pet-presence';
import { usePetRealtime } from '@/hooks/use-pet-realtime';
import { PetStage3D } from './pet-stage-3d';
import { StatBars } from './stat-bars';
import { ActionButtons } from './action-buttons';
import { PartnerPresenceIndicator } from './partner-presence-indicator';
import { InviteCodeBadge } from './invite-code-badge';
import { ActionHistoryFeed } from './action-history-feed';
import { MiniGamesHub } from '@/components/games/mini-games-hub';
import { PWAInstallButton } from '@/components/pwa/install-banner';
import { ThemeToggle } from '@/components/theme/theme-toggle';
import { SoundToggle } from '@/components/theme/sound-toggle';
import { petSfx } from '@/lib/games/sound-fx';
import type { PetActionRecord, PetActionType, PetRecord } from '@/types/pet';

interface PetShellProps {
  initialPet: PetRecord;
  initialActions: PetActionRecord[];
  currentUserId: string;
  currentDisplayName: string;
  memberCount: number;
}

export function PetShell({
  initialPet,
  initialActions,
  currentUserId,
  currentDisplayName,
  memberCount,
}: PetShellProps) {
  const [activeAction, setActiveAction] = useState<PetActionType | null>(null);
  const [actionTriggerId, setActionTriggerId] = useState(0);
  const [gamesOpen, setGamesOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleRemoteAction = useCallback(
    (actionType: PetActionType, actorId: string) => {
      if (actorId !== currentUserId) {
        setActiveAction(actionType);
        setActionTriggerId((n) => n + 1);
        petSfx.partnerAction();
      }
    },
    [currentUserId]
  );

  const {
    pet,
    setPet,
    actions,
    setActions,
    memberCount: liveMemberCount,
  } = usePetRealtime({
    initialPet,
    initialActions,
    initialMemberCount: memberCount,
    onRemoteAction: handleRemoteAction,
  });

  const { stats, mood } = usePetDecay(
    {
      hunger: pet.hunger,
      happiness: pet.happiness,
      energy: pet.energy,
    },
    pet.last_updated_at
  );

  const presence = usePetPresence(pet.id, currentUserId, currentDisplayName);
  const hasPartnerActivity = actions.some((a) => a.actor_id !== currentUserId);
  const effectiveMemberCount = Math.max(
    liveMemberCount,
    presence.partnerOnline || presence.onlineCount >= 2 ? 2 : 1,
    hasPartnerActivity ? 2 : 1
  );
  const moodInfo = MOOD_LABELS[mood];

  const handleAction = useCallback(
    (actionType: PetActionType) => {
      if (actionType === 'play') {
        setGamesOpen(true);
      }

      petSfx.playAction(actionType);

      if (isPending) return;
      setErrorMsg(null);
      setActiveAction(actionType);
      setActionTriggerId((n) => n + 1);

      const nowIso = new Date().toISOString();
      const decayedNow = calculateDecayedStats(
        { hunger: pet.hunger, happiness: pet.happiness, energy: pet.energy },
        pet.last_updated_at
      );
      const nextStats = applyActionToStats(decayedNow, actionType);

      setPet((prev) => ({
        ...prev,
        ...nextStats,
        last_updated_at: nowIso,
      }));

      startTransition(async () => {
        const result = await performPetActionAction({
          petId: pet.id,
          actionType,
        });

        if (!result.ok) {
          setErrorMsg(result.error ?? 'No se pudo sincronizar la acción.');
          return;
        }

        if (result.data) {
          setPet(result.data);
        }

        setActions((prev) => {
          const optimisticId = `local-${nowIso}`;
          if (prev.some((a) => a.created_at === nowIso && a.actor_id === currentUserId)) {
            return prev;
          }
          return [
            {
              id: optimisticId,
              pet_id: pet.id,
              actor_id: currentUserId,
              actor_name: currentDisplayName,
              action_type: actionType,
              created_at: nowIso,
            },
            ...prev,
          ].slice(0, 15);
        });
      });
    },
    [currentDisplayName, currentUserId, isPending, pet.energy, pet.happiness, pet.hunger, pet.id, pet.last_updated_at, setActions, setPet]
  );

  const handlePetTap = useCallback(() => handleAction('pet'), [handleAction]);
  const handleCloseGames = useCallback(() => setGamesOpen(false), []);

  return (
    <div className="min-h-screen bg-[#F6F3EC] text-[#2B231D] dark:bg-[#151922] dark:text-[#F4EFE6]">
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-4 sm:px-8">
        <span className="font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight whitespace-nowrap shrink-0">
          DuoPochi
        </span>
        <div className="hidden sm:flex items-center gap-2 text-sm text-[#6E6257] dark:text-[#A7B0C0] truncate">
          <span className="font-semibold text-[#2B231D] dark:text-[#F4EFE6]">{pet.name}</span>
          <span aria-hidden="true">·</span>
          <span>{moodInfo.label}</span>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <SoundToggle />
          <ThemeToggle />
          <PWAInstallButton />
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-10 pt-1 sm:px-8">
        <div className="grid grid-cols-1 items-start gap-7 lg:grid-cols-12">
          {/* Columna principal: Lienzo 3D + Botonera táctil 2.5D */}
          <section className="bubble-card rounded-[36px] p-4 sm:p-6 lg:col-span-7">
            <div className="flex flex-wrap items-baseline justify-between gap-2 px-1">
              <div>
                <h1 className="font-[family-name:var(--font-display)] text-2xl font-bold text-[#2B231D] dark:text-[#F4EFE6] sm:text-3xl">
                  {pet.name}
                </h1>
                <p className="text-sm text-[#6E6257] dark:text-[#A7B0C0]">
                  {moodInfo.label} · {moodInfo.hint}
                </p>
              </div>
              <span className="text-xs font-medium text-[#7C7064] dark:text-[#8E98AA]">
                Toca o arrastra en 3D
              </span>
            </div>

            <div className="bubble-inset relative mt-4 h-[310px] w-full overflow-hidden rounded-[28px] sm:h-[400px]">
              <PetStage3D
                species={pet.species}
                mood={mood}
                activeAction={activeAction}
                actionTriggerId={actionTriggerId}
                paused={gamesOpen}
                onPetTap={handlePetTap}
              />
            </div>

            {errorMsg && (
              <p
                role="alert"
                className="mt-3 flex items-center gap-2 text-sm font-medium text-[#C84839] dark:text-[#FF8A7A]"
              >
                <WifiOff className="h-4 w-4 shrink-0" />
                <span>{errorMsg}</span>
              </p>
            )}

            <div className="mt-5">
              <ActionButtons
                onAction={handleAction}
                disabledAction={isPending}
                lastAction={activeAction}
              />
            </div>
          </section>

          {/* Columna lateral: Estado, Presencia en vivo, Código e Historial */}
          <aside className="bubble-card space-y-6 rounded-[36px] p-5 sm:p-6 lg:col-span-5">
            <PartnerPresenceIndicator presence={presence} memberCount={effectiveMemberCount} />

            <hr className="border-[#EAE2D4] dark:border-[#2D3548]" />

            <StatBars stats={stats} />

            {effectiveMemberCount < 2 && (
              <>
                <hr className="border-[#EAE2D4] dark:border-[#2D3548]" />
                <InviteCodeBadge inviteCode={pet.invite_code} />
              </>
            )}

            <hr className="border-[#EAE2D4] dark:border-[#2D3548]" />

            <ActionHistoryFeed actions={actions} />
          </aside>
        </div>
      </main>

      <MiniGamesHub
        open={gamesOpen}
        species={pet.species}
        petName={pet.name}
        onClose={handleCloseGames}
      />
    </div>
  );
}
