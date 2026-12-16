'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Sparkles } from 'lucide-react';
import { createPetRoomAction } from '@/app/actions/pet';
import { SPECIES_OPTIONS } from '@/lib/pet/constants';
import type { PetSpecies } from '@/types/pet';

interface CreatePetCardProps {
  species: PetSpecies;
  onSpeciesChange: (species: PetSpecies) => void;
  disabled?: boolean;
}

export function CreatePetCard({
  species,
  onSpeciesChange,
  disabled = false,
}: CreatePetCardProps) {
  const router = useRouter();
  const [petName, setPetName] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    startTransition(async () => {
      const result = await createPetRoomAction({
        petName,
        species,
        displayName,
      });

      if (!result.ok) {
        setError(result.error ?? 'No se pudo crear la mascota.');
        return;
      }

      router.push('/pet');
      router.refresh();
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <span className="block text-sm font-semibold text-[#2B231D] dark:text-[#F4EFE6]">
          Elige tu mascota 3D
        </span>
        <div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-2">
          {SPECIES_OPTIONS.map((item) => {
            const active = species === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSpeciesChange(item.id)}
                className={`bubble-btn min-h-[56px] rounded-[22px] px-3 py-2.5 text-center ${
                  active ? 'bubble-btn-coral' : 'bubble-btn-cream'
                }`}
              >
                <span className="block text-sm font-semibold whitespace-nowrap">
                  {item.name}
                </span>
                <span
                  className={`block text-[11px] leading-tight ${
                    active ? 'text-white/90' : 'text-[#6E6257] dark:text-[#A7B0C0]'
                  }`}
                >
                  {item.tagline}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <label
          htmlFor="pet-name"
          className="block text-sm font-semibold text-[#2B231D] dark:text-[#F4EFE6]"
        >
          Nombre de la mascota
        </label>
        <input
          id="pet-name"
          type="text"
          required
          maxLength={24}
          value={petName}
          onChange={(e) => setPetName(e.target.value)}
          placeholder="Ej. Bolita, Nube, Canela"
          disabled={disabled || isPending}
          className="bubble-inset mt-2 min-h-[48px] w-full rounded-[20px] px-4 text-base text-[#2B231D] placeholder:text-[#9A8E80] focus:outline-none focus:ring-2 focus:ring-[#F26B5B] dark:text-[#F4EFE6] dark:placeholder:text-[#6B7488]"
        />
      </div>

      <div>
        <label
          htmlFor="creator-name"
          className="block text-sm font-semibold text-[#2B231D] dark:text-[#F4EFE6]"
        >
          Tu apodo
        </label>
        <input
          id="creator-name"
          type="text"
          maxLength={20}
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          placeholder="Ej. Alex"
          disabled={disabled || isPending}
          className="bubble-inset mt-2 min-h-[48px] w-full rounded-[20px] px-4 text-base text-[#2B231D] placeholder:text-[#9A8E80] focus:outline-none focus:ring-2 focus:ring-[#F26B5B] dark:text-[#F4EFE6] dark:placeholder:text-[#6B7488]"
        />
      </div>

      {error && (
        <p role="alert" className="text-sm font-medium text-[#C84839] dark:text-[#FF8A7A]">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={disabled || isPending || petName.trim().length === 0}
        className="bubble-btn bubble-btn-coral flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full px-6 py-3 text-base font-semibold disabled:cursor-not-allowed disabled:opacity-60"
      >
        <Sparkles className="h-4 w-4" />
        <span>{isPending ? 'Creando sala...' : 'Crear nueva mascota'}</span>
      </button>
    </form>
  );
}
