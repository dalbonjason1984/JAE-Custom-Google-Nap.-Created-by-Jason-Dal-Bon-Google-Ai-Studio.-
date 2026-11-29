import { useState } from 'react';
import { type AppMode } from '../utils/napLogic';

interface HeroBannerProps {
  mode: AppMode;
  dimmedByBattery: boolean;
}

export function HeroBanner({ mode, dimmedByBattery }: HeroBannerProps) {
  const [imgError, setImgError] = useState(false);
  const dimmed = mode === 'audio' || dimmedByBattery;

  return (
    <header
      className={`relative h-44 sm:h-48 lg:h-52 w-full overflow-hidden rounded-3xl border border-[var(--nap-line)] shadow-[0_14px_38px_rgba(120,90,30,0.22)] transition-opacity duration-500 ${
        dimmed ? 'opacity-65' : 'opacity-100'
      }`}
    >
      {!imgError ? (
        <img
          src="/assets/nap-hero.jpg"
          alt="Bebé durmiendo entre destellos dorados"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="absolute inset-0 h-full w-full object-cover object-[50%_22%]"
        />
      ) : (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-br from-[#c9a45c]/55 via-[#a6926f]/45 to-[#6f7f60]/60"
        />
      )}

      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-black/15"
      />

      <div className="relative z-10 flex h-full flex-col justify-end p-5 sm:p-6">
        <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-white">
          Google Nap
        </h1>
        <p className="mt-1 text-sm sm:text-base text-white/90">
          Rest in peace with Google Nap · by JAE Custom
        </p>
      </div>
    </header>
  );
}
