import { Download } from 'lucide-react';
import { useState } from 'react';
import { type AppLanguage } from '../utils/napLogic';
import { usePWAInstall } from '../utils/usePWA';

interface PWAInstallButtonProps {
  lang: AppLanguage;
  compact?: boolean;
}

export function PWAInstallButton({ lang, compact = false }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const en = lang === 'en';

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        aria-label={en ? 'Install Google Nap app' : 'Instalar aplicación Google Nap'}
        className={`font-ui inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-[#5c6b4e] bg-[#5c6b4e] text-xs font-medium text-white transition hover:opacity-95 dark:border-[#9fb08e] dark:bg-[#9fb08e] dark:text-[#1d1c19] ${
          compact ? 'px-2.5' : 'px-3.5'
        }`}
      >
        <Download className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{en ? 'Install App' : 'Instalar'}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="font-ui inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-[var(--nap-line)] px-2.5 text-xs font-medium text-[var(--nap-ink)] transition hover:border-[var(--nap-acc)]"
        >
          <Download className="h-3.5 w-3.5 text-[var(--nap-acc2)]" aria-hidden="true" />
          <span>{en ? 'Install iOS' : 'Instalar iOS'}</span>
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          >
            <div className="w-full max-w-sm rounded-3xl border border-[var(--nap-line)] bg-[var(--nap-bg)] p-6 text-[var(--nap-ink)] shadow-xl">
              <h3 id="ios-install-title" className="text-lg font-semibold">
                {en ? 'Install on iPhone / iPad' : 'Instalar en iPhone / iPad'}
              </h3>
              <p className="font-ui mt-2 text-sm leading-relaxed text-[var(--nap-mute)]">
                {en ? (
                  <>
                    1. Tap the <strong>Share</strong> button in Safari toolbar.
                    <br />
                    2. Scroll down and tap <strong>Add to Home Screen</strong>.
                  </>
                ) : (
                  <>
                    1. Toca el botón <strong>Compartir</strong> en Safari.
                    <br />
                    2. Selecciona <strong>Añadir a pantalla de inicio</strong>.
                  </>
                )}
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="font-ui mt-4 min-h-[42px] w-full rounded-xl bg-[#5c6b4e] text-sm font-medium text-white dark:bg-[#9fb08e] dark:text-[#1d1c19]"
              >
                {en ? 'Close' : 'Cerrar'}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
