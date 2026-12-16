'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { KeyRound } from 'lucide-react';
import { joinPetRoomAction } from '@/app/actions/pet';
import { normalizeInviteCode } from '@/lib/pet/invite-code';

interface JoinPetFormProps {
  disabled?: boolean;
}

export function JoinPetForm({ disabled = false }: JoinPetFormProps) {
  const router = useRouter();
  const [inviteCode, setInviteCode] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    startTransition(async () => {
      const result = await joinPetRoomAction({
        inviteCode,
        displayName,
      });

      if (!result.ok) {
        setError(result.error ?? 'No se pudo validar el código.');
        return;
      }

      router.push('/pet');
      router.refresh();
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label
          htmlFor="invite-code"
          className="block text-sm font-semibold text-[#2B231D] dark:text-[#F4EFE6]"
        >
          Código de invitación
        </label>
        <input
          id="invite-code"
          type="text"
          required
          maxLength={8}
          value={inviteCode}
          onChange={(e) => setInviteCode(normalizeInviteCode(e.target.value))}
          placeholder="Ej. A7K9P2"
          disabled={disabled || isPending}
          className="bubble-inset mt-2 min-h-[52px] w-full rounded-[20px] px-4 text-center font-mono text-xl font-bold tracking-[0.22em] text-[#2B231D] uppercase placeholder:tracking-normal placeholder:font-sans placeholder:text-base placeholder:font-normal placeholder:text-[#9A8E80] focus:outline-none focus:ring-2 focus:ring-[#4588E0] dark:text-[#F4EFE6] dark:placeholder:text-[#6B7488]"
        />
        <p className="mt-2 text-xs text-[#6E6257] dark:text-[#A7B0C0]">
          Cada mascota admite un máximo de 2 cuidadores vinculados en vivo.
        </p>
      </div>

      <div>
        <label
          htmlFor="partner-name"
          className="block text-sm font-semibold text-[#2B231D] dark:text-[#F4EFE6]"
        >
          Tu apodo
        </label>
        <input
          id="partner-name"
          type="text"
          maxLength={20}
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          placeholder="Ej. Sam"
          disabled={disabled || isPending}
          className="bubble-inset mt-2 min-h-[48px] w-full rounded-[20px] px-4 text-base text-[#2B231D] placeholder:text-[#9A8E80] focus:outline-none focus:ring-2 focus:ring-[#4588E0] dark:text-[#F4EFE6] dark:placeholder:text-[#6B7488]"
        />
      </div>

      {error && (
        <p role="alert" className="text-sm font-medium text-[#C84839] dark:text-[#FF8A7A]">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={disabled || isPending || inviteCode.trim().length < 4}
        className="bubble-btn bubble-btn-sky flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full px-6 py-3 text-base font-semibold disabled:cursor-not-allowed disabled:opacity-60"
      >
        <KeyRound className="h-4 w-4" />
        <span>{isPending ? 'Verificando código...' : 'Unirse con código'}</span>
      </button>
    </form>
  );
}
