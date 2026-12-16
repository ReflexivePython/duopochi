'use client';

import { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '@/hooks/use-pwa-install';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="bubble-btn bubble-btn-cream inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold whitespace-nowrap shrink-0"
      >
        <Download className="h-4 w-4 text-[#F26B5B]" />
        <span>Instalar App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="bubble-btn bubble-btn-cream inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold whitespace-nowrap shrink-0"
        >
          <Download className="h-4 w-4 text-[#F26B5B]" />
          <span>Instalar en iOS</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="bubble-card w-full max-w-sm rounded-[32px] p-6">
              <div className="flex items-start justify-between gap-4">
                <h2 className="font-[family-name:var(--font-display)] text-xl font-semibold text-[#2B231D] dark:text-[#F4EFE6]">
                  Instalar DuoPochi en iPhone
                </h2>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="bubble-btn bubble-btn-cream flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full"
                  aria-label="Cerrar instrucciones"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <ol className="mt-4 space-y-3 text-sm leading-relaxed text-[#5C5046] dark:text-[#B9C1D0]">
                <li className="flex items-center gap-2">
                  <span className="font-mono font-semibold text-[#F26B5B]">1.</span>
                  <span>
                    Toca el botón <Share className="mx-1 inline h-4 w-4" />{' '}
                    <strong>Compartir</strong> en Safari.
                  </span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="font-mono font-semibold text-[#F26B5B]">2.</span>
                  <span>
                    Selecciona <strong>Agregar a inicio</strong>.
                  </span>
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="bubble-btn bubble-btn-coral mt-6 min-h-[44px] w-full rounded-full px-5 py-2.5 text-sm font-semibold"
              >
                Entendido
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
