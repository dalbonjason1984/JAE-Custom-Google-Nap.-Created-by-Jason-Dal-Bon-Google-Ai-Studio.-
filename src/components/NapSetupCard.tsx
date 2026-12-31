import {
  AudioWaveform,
  BellOff,
  Hash,
  Lock,
  Shield,
  Sparkles,
  Trees,
  Upload,
  Wind,
  X,
} from 'lucide-react';
import { useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import { detectDndSupport } from '../utils/dndMode';
import {
  AMBIENT_OPTIONS,
  ATMOSPHERE_OPTIONS,
  DURATION_OPTIONS,
  FADE_OPTIONS,
  LATENCY_OPTIONS,
  MUSIC_OPTIONS,
  NAP_MOOD_OPTIONS,
  QUICK_MOOD_PRESETS,
  WAKE_OPTIONS,
  applyQuickMoodPreset,
  calculateEstimatedWakeTime,
  clampDurationMinutes,
  computeDurationFromWakeClock,
  findMatchingQuickMoodPreset,
  sanitizeLocalMoodTag,
  type AmbientSoundId,
  type AppLanguage,
  type AppMode,
  type BackgroundAtmosphereId,
  type NapMoodId,
  type NapSettings,
  type NoiseShieldLevel,
  type SleepMusicId,
  type WakeSoundId,
} from '../utils/napLogic';
import { CaregiverRestGuide } from './CaregiverRestGuide';

export type AudioPreviewKind = 'none' | 'nap' | 'wake';

interface NapSetupCardProps {
  settings: NapSettings;
  lang: AppLanguage;
  mode: AppMode;
  previewMode: AudioPreviewKind;
  customAmbFileName?: string | null;
  customWakeFileName?: string | null;
  onSelectCustomAudio?: (kind: 'amb' | 'wake', file: File) => void;
  onUpdateSettings: (partial: Partial<NapSettings>) => void;
  onTogglePreview: (kind: 'nap' | 'wake') => void;
  onOpenSoundStudio?: () => void;
  onStart: () => void;
}

const SEL_BTN =
  'border-[#5c6b4e] bg-[#5c6b4e] text-white dark:border-[#9fb08e] dark:bg-[#9fb08e] dark:text-[#1d1c19] dark:font-medium';
const UNSEL_BTN =
  'border-[var(--nap-line)] bg-transparent text-[var(--nap-ink)] hover:border-[var(--nap-acc)]';

export function NapSetupCard({
  settings,
  lang,
  mode,
  previewMode,
  customAmbFileName,
  customWakeFileName,
  onSelectCustomAudio,
  onUpdateSettings,
  onTogglePreview,
  onOpenSoundStudio,
  onStart,
}: NapSetupCardProps) {
  const [customInput, setCustomInput] = useState('');
  const [wakeTimeInput, setWakeTimeInput] = useState('');
  const matchedPreset = DURATION_OPTIONS.find((o) => o.value === settings.dur);
  const activeQuickMoodId = findMatchingQuickMoodPreset(settings);
  const en = lang === 'en';
  const audioDisabled = mode === 'visual';
  const estimatedWake = calculateEstimatedWakeTime(settings.dur, settings.latencyMin);

  const handleCustomSubmit = (e: FormEvent) => {
    e.preventDefault();
    const parsed = Number.parseInt(customInput, 10);
    if (Number.isFinite(parsed) && parsed > 0) {
      onUpdateSettings({ dur: clampDurationMinutes(parsed) });
      setCustomInput('');
    }
  };

  const handleWakeTimeChange = (e: ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setWakeTimeInput(val);
    const computed = computeDurationFromWakeClock(val, settings.latencyMin);
    if (computed !== null) {
      onUpdateSettings({ dur: computed });
    }
  };

  const handleFileChange = (kind: 'amb' | 'wake', e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && onSelectCustomAudio) {
      onSelectCustomAudio(kind, file);
    }
  };

  return (
    <section
      aria-labelledby="setup-heading"
      className="rounded-3xl border border-[var(--nap-line)] bg-[var(--nap-card)] p-4 sm:p-5 shadow-sm backdrop-blur-md"
    >
      <h2 id="setup-heading" className="sr-only">
        {en ? 'Nap Setup' : 'Configuración de siesta'}
      </h2>

      {/* Preajustes rápidos por estado / Quick Presets */}
      <div className="mb-4 border-b border-[var(--nap-line)] pb-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <span className="font-ui flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.08em] text-[var(--nap-mute)]">
            <Sparkles className="h-3.5 w-3.5 text-[#5c6b4e] dark:text-[#9fb08e]" aria-hidden="true" />
            {en ? 'Quick Presets' : 'Preajustes rápidos'}
          </span>
          <span className="font-ui text-xs text-[var(--nap-mute)]">
            {en
              ? 'Ambient + music + atmosphere combos'
              : 'Combos de ambiente + música + atmósfera'}
          </span>
        </div>

        <div
          className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2"
          role="group"
          aria-label={en ? 'Quick Presets' : 'Preajustes rápidos'}
        >
          {QUICK_MOOD_PRESETS.map((preset) => {
            const selected = activeQuickMoodId === preset.id;
            const title = en ? preset.en : preset.es;
            const summary = en ? preset.summaryEn : preset.summaryEs;
            return (
              <button
                key={preset.id}
                type="button"
                data-testid={`quick-preset-${preset.id}`}
                aria-pressed={selected}
                onClick={() => onUpdateSettings(applyQuickMoodPreset(settings, preset.id))}
                className={`flex min-h-[50px] flex-col items-start justify-center rounded-2xl border px-3.5 py-2 text-left transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--nap-acc2)] ${
                  selected
                    ? 'border-[#5c6b4e] bg-[#5c6b4e] text-white dark:border-[#9fb08e] dark:bg-[#9fb08e] dark:text-[#1d1c19]'
                    : 'border-[var(--nap-line)] bg-[var(--nap-bg)]/45 text-[var(--nap-ink)] hover:border-[var(--nap-acc)]'
                }`}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="text-sm font-medium">
                    {preset.emoji} {title}
                  </span>
                  <span
                    className={`font-ui text-[11px] tabular-nums ${
                      selected
                        ? 'text-white/85 dark:text-[#1d1c19]/80'
                        : 'text-[var(--nap-mute)]'
                    }`}
                  >
                    {preset.settings.dur}m
                  </span>
                </div>
                <span
                  className={`font-ui mt-0.5 text-[11px] ${
                    selected
                      ? 'text-white/85 dark:text-[#1d1c19]/80'
                      : 'text-[var(--nap-mute)]'
                  }`}
                >
                  {summary}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Estado descriptivo de la siesta / Nap Mood (Strictly local client-side tags) */}
      <div
        data-testid="nap-mood-section"
        className="mb-4 border-b border-[var(--nap-line)] pb-4"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <span className="font-ui flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.08em] text-[var(--nap-mute)]">
            <Hash className="h-3.5 w-3.5 text-[#c9a45c]" aria-hidden="true" />
            {en ? 'Nap Mood' : 'Nap Mood · Etiqueta personal'}
          </span>
          <span className="font-ui flex items-center gap-1 text-[11px] text-[var(--nap-mute)]">
            <Lock className="h-3 w-3 shrink-0" aria-hidden="true" />
            {en
              ? 'Local-only tag · never shared'
              : 'Solo en tu navegador · nunca se comparte'}
          </span>
        </div>

        <div
          className="mt-2 grid grid-cols-2 gap-2"
          role="group"
          aria-label={en ? 'Nap Mood' : 'Nap Mood'}
        >
          {NAP_MOOD_OPTIONS.map((moodOpt) => {
            const selected = settings.mood === moodOpt.value;
            const label = en ? moodOpt.en : moodOpt.es;
            return (
              <button
                key={moodOpt.value}
                type="button"
                data-testid={`nap-mood-${moodOpt.value}`}
                aria-pressed={selected}
                title={en ? moodOpt.descEn : moodOpt.descEs}
                onClick={() =>
                  onUpdateSettings({
                    mood: selected ? 'none' : (moodOpt.value as NapMoodId),
                  })
                }
                className={`font-ui flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border px-3 py-1.5 text-center text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--nap-acc2)] ${
                  selected ? SEL_BTN : UNSEL_BTN
                }`}
              >
                <span aria-hidden="true">{moodOpt.emoji}</span>
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {settings.mood !== 'none' && (
          <p className="font-ui mt-2 text-xs text-[var(--nap-mute)]">
            {(() => {
              const found = NAP_MOOD_OPTIONS.find((item) => item.value === settings.mood);
              if (!found) return null;
              return en
                ? `${found.descEn} (${found.exampleEn})`
                : `${found.descEs} (${found.exampleEs})`;
            })()}
          </p>
        )}

        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          <label htmlFor="nap-mood-tag-input" className="sr-only">
            {en ? 'Optional private mood hashtag' : 'Hashtag privado opcional'}
          </label>
          <input
            id="nap-mood-tag-input"
            data-testid="nap-mood-tag-input"
            type="text"
            maxLength={21}
            value={settings.moodTag}
            onChange={(e) => onUpdateSettings({ moodTag: e.target.value.slice(0, 21) })}
            onBlur={() =>
              onUpdateSettings({ moodTag: sanitizeLocalMoodTag(settings.moodTag) })
            }
            placeholder={
              en
                ? 'Optional #tag (e.g. #cribnap, max 20 chars)'
                : 'Hashtag privado opcional (ej. #siestabebe)'
            }
            className="font-ui min-h-[38px] flex-1 min-w-[180px] rounded-xl border border-[var(--nap-line)] bg-[var(--nap-bg)]/40 px-3 text-xs text-[var(--nap-ink)] placeholder:text-[var(--nap-mute)] focus:border-[var(--nap-acc)] focus:outline-none"
          />
          {settings.moodTag && (
            <div className="flex items-center gap-1.5">
              <span
                data-testid="nap-mood-tag-preview"
                className="font-ui rounded-lg border border-[var(--nap-line)] bg-[var(--nap-bg)]/60 px-2.5 py-1 text-xs font-medium text-[var(--nap-ink)]"
              >
                {sanitizeLocalMoodTag(settings.moodTag)}
              </span>
              <button
                type="button"
                aria-label={en ? 'Clear private tag' : 'Borrar hashtag'}
                onClick={() => onUpdateSettings({ moodTag: '' })}
                className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-xl border border-[var(--nap-line)] text-[var(--nap-mute)] transition hover:border-[var(--nap-acc)] hover:text-[var(--nap-ink)]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Duración */}
      <div>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <span className="font-ui text-xs font-medium uppercase tracking-[0.08em] text-[var(--nap-mute)]">
            {en ? 'Duration' : 'Duración'}
          </span>
          <span className="font-ui text-xs text-[var(--nap-acc2)] dark:text-[#b9c9a8]">
            {matchedPreset?.tag
              ? `${matchedPreset.tag} · ${settings.dur} min`
              : !matchedPreset
                ? en
                  ? `Custom: ${settings.dur} min`
                  : `Personalizada: ${settings.dur} min`
                : `${settings.dur} min`}{' '}
            · {en ? `Wake ~${estimatedWake}` : `Despertar ~${estimatedWake}`}
          </span>
        </div>

        <div
          className="mt-2 flex flex-wrap items-center gap-2"
          role="group"
          aria-label={en ? 'Duration' : 'Duración'}
        >
          {DURATION_OPTIONS.map((opt) => {
            const selected = settings.dur === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                aria-pressed={selected}
                title={opt.tag ? `${opt.tag} (${opt.value} min)` : undefined}
                onClick={() => onUpdateSettings({ dur: opt.value })}
                className={`min-h-[42px] rounded-full border px-3 py-1.5 text-sm transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--nap-acc2)] ${
                  selected ? SEL_BTN : UNSEL_BTN
                }`}
              >
                {en ? opt.en : opt.es}
              </button>
            );
          })}

          <form onSubmit={handleCustomSubmit} className="flex items-center gap-1.5">
            <label htmlFor="custom-minutes" className="sr-only">
              {en ? 'Custom minutes' : 'Minutos personalizados'}
            </label>
            <input
              id="custom-minutes"
              type="number"
              min={1}
              max={240}
              value={customInput}
              onChange={(e) => setCustomInput(e.target.value)}
              placeholder={en ? 'e.g. 20 min' : 'Ej. 20 min'}
              className="font-ui min-h-[42px] w-24 rounded-full border border-[var(--nap-line)] bg-transparent px-3 text-sm text-[var(--nap-ink)] placeholder:text-[var(--nap-mute)] focus:border-[var(--nap-acc)] focus:outline-none"
            />
            <button
              type="submit"
              className="font-ui min-h-[42px] rounded-full border border-[var(--nap-line)] px-3 text-xs font-medium text-[var(--nap-ink)] transition hover:border-[var(--nap-acc)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--nap-acc2)]"
            >
              {en ? 'Set' : 'Fijar'}
            </button>
          </form>
        </div>
      </div>

      {/* Latencia de sueño, Hora despertar objetivo & Respiración 4-7-8 */}
      <div className="mt-4 grid grid-cols-1 gap-3 border-t border-[var(--nap-line)] pt-3.5 sm:grid-cols-12 sm:items-end">
        <div className="sm:col-span-5">
          <span className="font-ui block text-xs font-medium uppercase tracking-[0.08em] text-[var(--nap-mute)]">
            {en ? 'Sleep Latency Buffer' : 'Latencia para dormir'}
          </span>
          <div className="mt-1.5 flex flex-wrap gap-1.5" role="group" aria-label={en ? 'Sleep Latency' : 'Latencia'}>
            {LATENCY_OPTIONS.map((lat) => {
              const selected = settings.latencyMin === lat;
              return (
                <button
                  key={lat}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onUpdateSettings({ latencyMin: lat })}
                  className={`font-ui min-h-[36px] rounded-full border px-2.5 text-xs transition ${
                    selected ? SEL_BTN : UNSEL_BTN
                  }`}
                >
                  {lat === 0 ? (en ? '0 min' : '0 min') : `+${lat}m`}
                </button>
              );
            })}
          </div>
        </div>

        <div className="sm:col-span-4">
          <label
            htmlFor="wake-clock-sync"
            className="font-ui block text-xs font-medium uppercase tracking-[0.08em] text-[var(--nap-mute)]"
          >
            {en ? 'Target Wake Time' : 'Hora despertar'}
          </label>
          <input
            id="wake-clock-sync"
            type="time"
            value={wakeTimeInput}
            onChange={handleWakeTimeChange}
            className="font-ui mt-1.5 min-h-[36px] w-full rounded-xl border border-[var(--nap-line)] bg-transparent px-3 text-xs text-[var(--nap-ink)] focus:border-[var(--nap-acc)] focus:outline-none"
          />
        </div>

        <div className="sm:col-span-3">
          <button
            type="button"
            aria-pressed={settings.breathingGuide}
            onClick={() => onUpdateSettings({ breathingGuide: !settings.breathingGuide })}
            className={`font-ui flex min-h-[36px] w-full items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition ${
              settings.breathingGuide ? SEL_BTN : UNSEL_BTN
            }`}
          >
            <Wind className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{en ? '4-7-8 Guide' : 'Guía 4-7-8'}</span>
          </button>
        </div>
      </div>

      {/* Sonido ambiente */}
      <div className="mt-4">
        <div className="flex items-baseline justify-between gap-2">
          <span className="font-ui block text-xs font-medium uppercase tracking-[0.08em] text-[var(--nap-mute)]">
            {en ? 'Ambient Sound' : 'Sonido ambiente'}
          </span>
          {audioDisabled && (
            <span className="font-ui text-xs text-[var(--nap-mute)]">
              {en ? 'Muted in Visual mode' : 'Silenciado en modo Visual'}
            </span>
          )}
        </div>
        <div
          className="mt-2 flex flex-wrap gap-2"
          role="group"
          aria-label={en ? 'Ambient Sound' : 'Sonido ambiente'}
        >
          {AMBIENT_OPTIONS.map((opt) => {
            const selected = settings.amb === opt.value;
            const text = en ? opt.en : opt.es;
            return (
              <button
                key={opt.value}
                type="button"
                aria-pressed={selected}
                onClick={() => onUpdateSettings({ amb: opt.value as AmbientSoundId })}
                className={`min-h-[42px] rounded-full border px-3 py-1.5 text-sm transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--nap-acc2)] ${
                  selected ? SEL_BTN : UNSEL_BTN
                }`}
              >
                {opt.emoji ? `${opt.emoji} ${text}` : text}
              </button>
            );
          })}
        </div>

        {settings.amb === 'custom_amb' && (
          <div className="mt-2 flex flex-wrap items-center gap-2 rounded-2xl border border-[var(--nap-line)] bg-[var(--nap-bg)]/50 px-3 py-2">
            <label
              htmlFor="custom-amb-file"
              className="font-ui inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--nap-line)] bg-[var(--nap-card)] px-3 text-xs font-medium text-[var(--nap-ink)] hover:border-[var(--nap-acc)]"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{en ? 'Choose MP3/WAV' : 'Subir MP3/WAV'}</span>
            </label>
            <input
              id="custom-amb-file"
              type="file"
              accept="audio/*"
              onChange={(e) => handleFileChange('amb', e)}
              className="sr-only"
            />
            <span className="font-ui truncate text-xs text-[var(--nap-mute)]">
              {customAmbFileName || (en ? 'No local file selected' : 'Sin archivo local cargado')}
            </span>
          </div>
        )}
      </div>

      {/* Atmósfera de naturaleza superpuesta (Background Atmosphere Overlay) */}
      <div className="mt-4 border-t border-[var(--nap-line)] pt-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-ui flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.08em] text-[var(--nap-mute)]">
            <Trees className="h-3.5 w-3.5 text-[#5c6b4e] dark:text-[#9fb08e]" aria-hidden="true" />
            {en ? 'Background Atmosphere Overlay' : 'Atmósfera de fondo superpuesta'}
          </span>
          {onOpenSoundStudio && (
            <button
              type="button"
              onClick={onOpenSoundStudio}
              className="font-ui inline-flex min-h-[30px] items-center gap-1.5 rounded-lg border border-[var(--nap-line)] bg-[var(--nap-bg)]/70 px-2.5 text-[11px] font-medium text-[var(--nap-ink)] transition hover:border-[var(--nap-acc)]"
            >
              <AudioWaveform className="h-3.5 w-3.5 text-[#5c6b4e] dark:text-[#9fb08e]" aria-hidden="true" />
              <span>{en ? 'Sound Enhancer HUD' : 'Mejorador & Estudio HUD'}</span>
            </button>
          )}
        </div>

        <div
          className="mt-2 flex flex-wrap gap-2"
          role="group"
          aria-label={en ? 'Background Atmosphere' : 'Atmósfera de fondo'}
        >
          {ATMOSPHERE_OPTIONS.map((opt) => {
            const selected = settings.atmosphere === opt.value;
            const text = en ? opt.en : opt.es;
            return (
              <button
                key={opt.value}
                type="button"
                aria-pressed={selected}
                onClick={() =>
                  onUpdateSettings({ atmosphere: opt.value as BackgroundAtmosphereId })
                }
                className={`min-h-[42px] rounded-full border px-3 py-1.5 text-sm transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--nap-acc2)] ${
                  selected ? SEL_BTN : UNSEL_BTN
                }`}
              >
                {opt.emoji ? `${opt.emoji} ${text}` : text}
              </button>
            );
          })}
        </div>

        {!audioDisabled && (
          <div
            className={`mt-2.5 flex items-center gap-3 rounded-2xl border border-[var(--nap-line)] bg-[var(--nap-bg)]/45 px-3 py-2 transition-opacity ${
              settings.atmosphere === 'none' ? 'opacity-65' : 'opacity-100'
            }`}
          >
            <label
              htmlFor="atmosphere-mix-vol"
              className="font-ui shrink-0 text-xs text-[var(--nap-mute)]"
            >
              {en ? 'Atmosphere volume' : 'Volumen atmósfera'}
            </label>
            <input
              id="atmosphere-mix-vol"
              data-testid="atmosphere-volume-slider"
              type="range"
              min={5}
              max={100}
              value={settings.atmosphereVol}
              onChange={(e) => onUpdateSettings({ atmosphereVol: Number(e.target.value) })}
              className="h-7 w-full cursor-pointer accent-[var(--nap-acc2)]"
            />
            <span className="font-ui w-10 text-right tabular-nums text-xs text-[var(--nap-ink)]">
              {settings.atmosphereVol}%
            </span>
          </div>
        )}
      </div>

      {/* Música para dormir & despertar */}
      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <span className="font-ui block text-xs font-medium uppercase tracking-[0.08em] text-[var(--nap-mute)]">
            {en ? 'Sleep Music' : 'Música para dormir'}
          </span>
          <div
            className="mt-2 flex flex-wrap gap-2"
            role="group"
            aria-label={en ? 'Sleep Music' : 'Música para dormir'}
          >
            {MUSIC_OPTIONS.map((opt) => {
              const selected = settings.mus === opt.value;
              const text = en ? opt.en : opt.es;
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onUpdateSettings({ mus: opt.value as SleepMusicId })}
                  className={`min-h-[42px] rounded-full border px-3 py-1.5 text-sm transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--nap-acc2)] ${
                    selected ? SEL_BTN : UNSEL_BTN
                  }`}
                >
                  {opt.emoji ? `${opt.emoji} ${text}` : text}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <span className="font-ui block text-xs font-medium uppercase tracking-[0.08em] text-[var(--nap-mute)]">
            {en ? 'Wake Sound' : 'Música para despertar'}
          </span>
          <div
            className="mt-2 flex flex-wrap gap-2"
            role="group"
            aria-label={en ? 'Wake Sound' : 'Música para despertar'}
          >
            {WAKE_OPTIONS.map((opt) => {
              const selected = settings.wake === opt.value;
              const text = en ? opt.en : opt.es;
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onUpdateSettings({ wake: opt.value as WakeSoundId })}
                  className={`min-h-[42px] rounded-full border px-3 py-1.5 text-sm transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--nap-acc2)] ${
                    selected ? SEL_BTN : UNSEL_BTN
                  }`}
                >
                  {opt.emoji ? `${opt.emoji} ${text}` : text}
                </button>
              );
            })}
          </div>

          {settings.wake === 'custom_wake' && (
            <div className="mt-2 flex flex-wrap items-center gap-2 rounded-2xl border border-[var(--nap-line)] bg-[var(--nap-bg)]/50 px-3 py-2">
              <label
                htmlFor="custom-wake-file"
                className="font-ui inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--nap-line)] bg-[var(--nap-card)] px-2.5 text-xs font-medium text-[var(--nap-ink)] hover:border-[var(--nap-acc)]"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{en ? 'Wake MP3/WAV' : 'MP3 Despertar'}</span>
              </label>
              <input
                id="custom-wake-file"
                type="file"
                accept="audio/*"
                onChange={(e) => handleFileChange('wake', e)}
                className="sr-only"
              />
              <span className="font-ui truncate text-xs text-[var(--nap-mute)]">
                {customWakeFileName || (en ? 'No file' : 'Sin archivo')}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Volumen y Fade */}
      <div className="mt-4 grid grid-cols-1 gap-3 border-t border-[var(--nap-line)] pt-3.5 sm:grid-cols-12 sm:items-center">
        <div className="sm:col-span-7">
          <div className="flex items-center justify-between">
            <label
              htmlFor="nap-volume"
              className="font-ui text-xs font-medium uppercase tracking-[0.08em] text-[var(--nap-mute)]"
            >
              {en ? 'Volume' : 'Volumen'}
            </label>
            <span className="font-ui tabular-nums text-xs text-[var(--nap-mute)]">
              {settings.vol}%
            </span>
          </div>
          <input
            id="nap-volume"
            type="range"
            min={5}
            max={100}
            value={settings.vol}
            onChange={(e) => onUpdateSettings({ vol: Number(e.target.value) })}
            className="mt-1 h-8 w-full cursor-pointer accent-[var(--nap-acc2)]"
          />
        </div>

        <div className="sm:col-span-5 sm:pl-3">
          <span className="font-ui block text-xs font-medium uppercase tracking-[0.08em] text-[var(--nap-mute)]">
            {en ? 'Ending Fade-Out' : 'Fade-out final'}
          </span>
          <div
            className="mt-1.5 flex flex-wrap gap-1.5"
            role="group"
            aria-label={en ? 'Ending Fade-Out' : 'Fade-out final'}
          >
            {FADE_OPTIONS.map((opt) => {
              const selected = settings.fadeSec === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onUpdateSettings({ fadeSec: opt.value })}
                  className={`font-ui min-h-[38px] rounded-full border px-3 text-xs transition ${
                    selected ? SEL_BTN : UNSEL_BTN
                  }`}
                >
                  {en ? opt.en : opt.es}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Escudo anti-ruido */}
      {!audioDisabled && (
        <div className="mt-4 border-t border-[var(--nap-line)] pt-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-ui flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.08em] text-[var(--nap-mute)]">
              <Shield className="h-3.5 w-3.5 text-[#c9a45c]" aria-hidden="true" />
              {en ? 'Heavy Noise Shield' : 'Escudo anti-ruido'}
            </span>
            <span className="font-ui text-xs text-[var(--nap-mute)]">
              {settings.noiseShield === 'heavy'
                ? en
                  ? 'Strong low-frequency cushion'
                  : 'Blindaje acústico intenso'
                : settings.noiseShield === 'balanced'
                  ? en
                    ? 'Adaptive gentle masking'
                    : 'Enmascaramiento equilibrado'
                  : en
                    ? 'Disabled'
                    : 'Desactivado'}
            </span>
          </div>
          <div
            className="mt-2 flex flex-wrap gap-2"
            role="group"
            aria-label={en ? 'Heavy Noise Shield' : 'Escudo anti-ruido'}
          >
            {(
              [
                { id: 'off', es: 'Desactivado', en: 'Off' },
                { id: 'balanced', es: 'Equilibrado', en: 'Balanced' },
                { id: 'heavy', es: 'Ruido Intenso', en: 'Heavy Noise' },
              ] as const
            ).map((opt) => {
              const selected = settings.noiseShield === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onUpdateSettings({ noiseShield: opt.id as NoiseShieldLevel })}
                  className={`font-ui min-h-[38px] rounded-full border px-3 text-xs transition ${
                    selected ? SEL_BTN : UNSEL_BTN
                  }`}
                >
                  {en ? opt.en : opt.es}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Interruptor rápido de modo No Molestias (DND) del navegador */}
      <AutoDndToggleRow
        lang={lang}
        enabled={settings.autoDnd}
        onToggle={() => onUpdateSettings({ autoDnd: !settings.autoDnd })}
      />

      {/* Calculador de horas por edad y guía simple (LFO, Web Audio, 4-7-8) */}
      <CaregiverRestGuide lang={lang} onApplyRecommendation={onUpdateSettings} />

      {/* Web Audio DSP Preview Controls */}
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button
          type="button"
          disabled={
            audioDisabled ||
            (settings.amb === 'none' &&
              settings.mus === 'none' &&
              settings.atmosphere === 'none')
          }
          aria-pressed={previewMode === 'nap'}
          onClick={() => onTogglePreview('nap')}
          className={`font-ui min-h-[40px] rounded-xl border px-3 text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-45 ${
            previewMode === 'nap' ? SEL_BTN : UNSEL_BTN
          }`}
        >
          {previewMode === 'nap'
            ? en
              ? '⏹ Stop sound preview'
              : '⏹ Detener sonido'
            : en
              ? '🔊 Test sleep sound'
              : '🔊 Probar sonido'}
        </button>

        <button
          type="button"
          disabled={audioDisabled}
          aria-pressed={previewMode === 'wake'}
          onClick={() => onTogglePreview('wake')}
          className={`font-ui min-h-[40px] rounded-xl border px-3 text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-45 ${
            previewMode === 'wake' ? SEL_BTN : UNSEL_BTN
          }`}
        >
          {previewMode === 'wake'
            ? en
              ? '⏹ Stop wake preview'
              : '⏹ Detener despertar'
            : en
              ? '🔔 Test wake alarm'
              : '🔔 Probar despertar'}
        </button>
      </div>

      <button
        type="button"
        onClick={onStart}
        className="mt-3 flex min-h-[50px] w-full items-center justify-center rounded-2xl bg-[#5c6b4e] px-6 py-3 text-lg font-medium text-white shadow-sm transition hover:opacity-95 active:scale-[0.99] dark:bg-[#9fb08e] dark:text-[#1d1c19] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--nap-acc2)]"
      >
        {en ? '😴 Start Nap' : '😴 Empezar siesta'}
        {settings.latencyMin > 0 ? ` (+${settings.latencyMin}m)` : ''}
      </button>
    </section>
  );
}

function AutoDndToggleRow({
  lang,
  enabled,
  onToggle,
}: {
  lang: AppLanguage;
  enabled: boolean;
  onToggle: () => void;
}) {
  const en = lang === 'en';
  const support = useMemo(() => detectDndSupport(), []);
  const active = support.supported && enabled;

  return (
    <div
      data-testid="auto-dnd-card"
      className="mt-3 rounded-2xl border border-[var(--nap-line)] bg-[var(--nap-bg)]/50 p-3.5"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <BellOff
              className={`h-4 w-4 shrink-0 ${
                active ? 'text-[var(--nap-acc2)]' : 'text-[var(--nap-mute)]'
              }`}
              aria-hidden="true"
            />
            <span className="text-sm font-medium text-[var(--nap-ink)]">
              {en ? 'Auto DND (Do Not Disturb)' : 'Auto DND (No Molestias)'}
            </span>
            <span
              data-testid="auto-dnd-support-label"
              className={`font-ui text-[11px] font-medium ${
                support.supported ? 'text-emerald-700 dark:text-emerald-400' : 'text-[var(--nap-mute)]'
              }`}
            >
              {support.supported
                ? en
                  ? 'Supported'
                  : 'Soportado'
                : en
                  ? 'Unsupported'
                  : 'No soportado'}
            </span>
          </div>
          <p className="font-ui mt-1 text-xs leading-relaxed text-[var(--nap-mute)]">
            {support.supported
              ? en
                ? 'Automatically activates browser-level quiet mode during your nap (does not override OS system DND).'
                : 'Activa automáticamente el modo silencioso del navegador durante la siesta (no modifica el DND del sistema operativo).'
              : en
                ? 'This browser does not expose quiet-session APIs.'
                : 'Este navegador no expone APIs de sesión silenciosa.'}
          </p>
        </div>

        <button
          type="button"
          data-testid="auto-dnd-toggle"
          role="switch"
          aria-checked={active}
          disabled={!support.supported}
          onClick={onToggle}
          className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--nap-acc2)] disabled:cursor-not-allowed disabled:opacity-45 ${
            active
              ? 'border-[#5c6b4e] bg-[#5c6b4e] dark:border-[#9fb08e] dark:bg-[#9fb08e]'
              : 'border-[var(--nap-line)] bg-[var(--nap-card)]'
          }`}
          aria-label={en ? 'Toggle Auto Do Not Disturb mode' : 'Activar modo No Molestias automático'}
        >
          <span
            className={`inline-block h-5 w-5 transform rounded-full shadow-sm transition-transform ${
              active
                ? 'translate-x-6 bg-white dark:bg-[#1d1c19]'
                : 'translate-x-1 bg-[var(--nap-mute)]'
            }`}
          />
        </button>
      </div>
    </div>
  );
}



