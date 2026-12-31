import { Download, ExternalLink, Maximize2, RotateCw, Smartphone } from 'lucide-react';
import { useState } from 'react';
import {
  UPLOADED_MINI_APP_ASSET_PATH,
  UPLOADED_MINI_APP_DOWNLOAD_NAME,
} from '../utils/appIntro';
import type { AppLanguage } from '../utils/napLogic';

interface HtmlMiniAppFrameProps {
  lang: AppLanguage;
}

export function HtmlMiniAppFrame({ lang }: HtmlMiniAppFrameProps) {
  const en = lang === 'en';
  const [viewportMode, setViewportMode] = useState<'full' | 'mobile'>('full');
  const [reloadNonce, setReloadNonce] = useState(0);

  return (
    <section
      aria-labelledby="html-miniapp-heading"
      data-testid="html-miniapp-panel"
      className="rounded-3xl border border-[var(--nap-line)] bg-[var(--nap-card)] p-4 sm:p-5 shadow-sm backdrop-blur-md"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="font-ui flex flex-wrap items-center gap-2 text-xs text-[var(--nap-mute)]">
            <span>{en ? 'Single-File HTML5 Edition' : 'Edición HTML5 Archivo Único'}</span>
            <span aria-hidden="true">·</span>
            <span>{en ? 'Live Web Audio + PDFs' : 'Web Audio + PDFs integrados'}</span>
          </div>
          <h2
            id="html-miniapp-heading"
            className="mt-1 text-lg sm:text-xl font-semibold text-[var(--nap-ink)]"
          >
            {en
              ? 'Google Nap Classic Mini-App'
              : 'Mini-App Clásica Google Nap'}
          </h2>
          <p className="font-ui mt-1 text-xs sm:text-sm leading-relaxed text-[var(--nap-mute)]">
            {en
              ? 'Your complete uploaded standalone mini-app running live below: select Duration, Rain/Ocean/White Noise, Lullaby, Wake Melody, start a nap countdown, rate with stars, or download its embedded technical PDFs.'
              : 'Tu mini-app autocontenida ejecutándose en vivo abajo: elige duración, lluvia/océano/ruido blanco, nana y despertar, inicia la siesta, califica con estrellas o descarga sus dos PDFs integrados.'}
          </p>
        </div>

        <div className="flex w-full min-w-0 flex-wrap items-center gap-2 sm:w-auto">
          <div
            role="group"
            aria-label={en ? 'Mini-app frame size' : 'Tamaño de vista'}
            className="flex items-center gap-1 rounded-xl border border-[var(--nap-line)] p-1"
          >
            <button
              type="button"
              aria-pressed={viewportMode === 'full'}
              onClick={() => setViewportMode('full')}
              className={`font-ui inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2.5 text-xs whitespace-nowrap transition ${
                viewportMode === 'full'
                  ? 'bg-[#5c6b4e] text-white dark:bg-[#9fb08e] dark:text-[#1d1c19] font-medium'
                  : 'text-[var(--nap-ink)] hover:bg-[var(--nap-bg)]/60'
              }`}
            >
              <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{en ? 'Full' : 'Ancho'}</span>
            </button>
            <button
              type="button"
              aria-pressed={viewportMode === 'mobile'}
              onClick={() => setViewportMode('mobile')}
              className={`font-ui inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2.5 text-xs whitespace-nowrap transition ${
                viewportMode === 'mobile'
                  ? 'bg-[#5c6b4e] text-white dark:bg-[#9fb08e] dark:text-[#1d1c19] font-medium'
                  : 'text-[var(--nap-ink)] hover:bg-[var(--nap-bg)]/60'
              }`}
            >
              <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
              <span>390px</span>
            </button>
          </div>

          <button
            type="button"
            data-testid="reload-miniapp-btn"
            onClick={() => setReloadNonce((n) => n + 1)}
            className="font-ui inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--nap-line)] px-3 text-xs font-medium text-[var(--nap-ink)] whitespace-nowrap transition hover:border-[var(--nap-acc)]"
          >
            <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{en ? 'Reload' : 'Recargar'}</span>
          </button>

          <a
            href={UPLOADED_MINI_APP_ASSET_PATH}
            download={UPLOADED_MINI_APP_DOWNLOAD_NAME}
            className="font-ui inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--nap-line)] px-3 text-xs font-medium text-[var(--nap-ink)] whitespace-nowrap transition hover:border-[var(--nap-acc)]"
          >
            <Download className="h-3.5 w-3.5 text-[#c9a45c]" aria-hidden="true" />
            <span>{en ? 'Save .HTML' : 'Guardar .HTML'}</span>
          </a>

          <a
            href={UPLOADED_MINI_APP_ASSET_PATH}
            target="_blank"
            rel="noopener noreferrer"
            className="font-ui inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#5c6b4e] px-3.5 text-xs font-semibold text-white whitespace-nowrap transition hover:opacity-95 dark:bg-[#9fb08e] dark:text-[#1d1c19]"
          >
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{en ? 'Open Standalone' : 'Abrir Sola'}</span>
          </a>
        </div>
      </div>

      {/* Embedded Live HTML5 Mini-App Frame */}
      <div className="mt-4">
        <div
          className={`mx-auto overflow-hidden rounded-2xl border border-[var(--nap-line)] bg-[#f4efe6] transition-all duration-200 ${
            viewportMode === 'mobile' ? 'max-w-[390px] shadow-md' : 'w-full'
          }`}
        >
          <iframe
            key={reloadNonce}
            data-testid="uploaded-miniapp-iframe"
            src={UPLOADED_MINI_APP_ASSET_PATH}
            title={
              en
                ? 'Google Nap Classic Single-File HTML5 Mini-App'
                : 'Mini-App Clásica Google Nap HTML5 de Archivo Único'
            }
            className="block h-[760px] w-full border-0 bg-[#f4efe6]"
          />
        </div>
      </div>
    </section>
  );
}
