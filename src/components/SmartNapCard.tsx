import { AlertTriangle, CheckCircle2, ChevronDown, ChevronUp, Mic, Play, Shield, Sparkles, Volume2 } from 'lucide-react';
import { useState } from 'react';
import { type NapAudioEngine } from '../utils/napAudio';
import {
  DEFAULT_SMART_NAP_INPUT,
  getAmbientLabel,
  getMusicLabel,
  getWakeLabel,
  normalizeSmartNapAnalysis,
  type AppLanguage,
  type AppMode,
  type Chronotype,
  type LightLevelType,
  type NapRecord,
  type NapSettings,
  type NoiseSourceTag,
  type RoomConformationType,
  type RoomOpeningType,
  type SmartNapAnalysis,
  type SmartNapRoomInput,
  type ThermalStateType,
} from '../utils/napLogic';
import { PediatricNapCalculator } from './PediatricNapCalculator';
import { SmartNapEfficiencyDashboard } from './SmartNapEfficiencyDashboard';

interface SmartNapCardProps {
  lang: AppLanguage;
  chronotype: Chronotype;
  currentDuration: number;
  dailyGoalMin?: number;
  currentSettings?: Partial<NapSettings>;
  resolvedTheme?: 'light' | 'dark';
  mode?: AppMode;
  audioEngine?: NapAudioEngine | null;
  history: NapRecord[];
  lastAnalysis: SmartNapAnalysis | null;
  onSaveAnalysis: (analysis: SmartNapAnalysis) => void;
  onApplyRecommendation: (partial: Partial<NapSettings>, startImmediately: boolean) => void;
}

const SEL_BTN =
  'border-[#5c6b4e] bg-[#5c6b4e] text-white dark:border-[#9fb08e] dark:bg-[#9fb08e] dark:text-[#1d1c19] dark:font-medium';
const UNSEL_BTN =
  'border-[var(--nap-line)] bg-transparent text-[var(--nap-ink)] hover:border-[var(--nap-acc)]';

export function SmartNapCard({
  lang,
  chronotype,
  currentDuration,
  dailyGoalMin = 90,
  currentSettings,
  resolvedTheme = 'light',
  mode = 'av',
  audioEngine = null,
  history,
  lastAnalysis,
  onSaveAnalysis,
  onApplyRecommendation,
}: SmartNapCardProps) {
  const en = lang === 'en';
  const [input, setInput] = useState<SmartNapRoomInput>(() => ({
    ...DEFAULT_SMART_NAP_INPUT,
    durationMin: currentDuration,
  }));
  const [isShieldCheckOpen, setIsShieldCheckOpen] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isSamplingMic, setIsSamplingMic] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const toggleNoiseSource = (tag: NoiseSourceTag) => {
    setInput((prev) => {
      if (tag === 'quiet') {
        return { ...prev, noiseSources: ['quiet'] };
      }
      const withoutQuiet = prev.noiseSources.filter((t) => t !== 'quiet');
      const exists = withoutQuiet.includes(tag);
      const next = exists
        ? withoutQuiet.filter((t) => t !== tag)
        : [...withoutQuiet, tag];
      return { ...prev, noiseSources: next.length > 0 ? next : ['quiet'] };
    });
  };

  const handleSampleRoomNoise = async () => {
    if (isSamplingMic) return;
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setErrorMsg(
        en
          ? 'Microphone sampling is not supported in this browser.'
          : 'La medición por micrófono no está disponible en este navegador.',
      );
      return;
    }

    setErrorMsg(null);
    setIsSamplingMic(true);
    let stream: MediaStream | null = null;
    let ctx: AudioContext | null = null;

    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) throw new Error('AudioContext unavailable');

      ctx = new Ctor();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);

      const buf = new Float32Array(analyser.fftSize);
      let maxRms = 0.001;
      const start = Date.now();

      await new Promise<void>((resolve) => {
        const timer = window.setInterval(() => {
          analyser.getFloatTimeDomainData(buf);
          let sumSq = 0;
          for (let i = 0; i < buf.length; i++) sumSq += buf[i] * buf[i];
          const rms = Math.sqrt(sumSq / buf.length);
          if (rms > maxRms) maxRms = rms;
          if (Date.now() - start >= 1800) {
            window.clearInterval(timer);
            resolve();
          }
        }, 100);
      });

      const estimatedDb = Math.min(95, Math.max(24, Math.round(92 + 20 * Math.log10(maxRms))));
      setInput((prev) => ({ ...prev, ambientDbEstimate: estimatedDb }));
    } catch {
      setErrorMsg(
        en
          ? 'Could not access microphone; you can still analyze the room manually.'
          : 'No se pudo acceder al micrófono; puedes analizar la sala igualmente con las opciones.',
      );
    } finally {
      if (stream) stream.getTracks().forEach((t) => t.stop());
      if (ctx) void ctx.close().catch(() => {});
      setIsSamplingMic(false);
    }
  };

  const handleAnalyze = async () => {
    setIsAnalyzing(true);
    setErrorMsg(null);
    try {
      const response = await fetch('/api/smart-nap/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...input,
          durationMin: currentDuration,
          chronotype,
          lang,
        }),
      });

      const payload = (await response.json()) as Record<string, unknown>;
      if (!response.ok) {
        const msg =
          typeof payload.error === 'string'
            ? payload.error
            : en
              ? 'Could not complete Smart Nap analysis.'
              : 'No se pudo completar el análisis Smart Nap.';
        setErrorMsg(msg);
        return;
      }

      const normalized = normalizeSmartNapAnalysis(payload);
      if (!normalized) {
        setErrorMsg(en ? 'Unexpected AI response format.' : 'Formato de respuesta inesperado.');
        return;
      }
      onSaveAnalysis(normalized);
    } catch {
      setErrorMsg(
        en
          ? 'Network error contacting the Smart Nap companion.'
          : 'Error de red al conectar con el acompañante Smart Nap.',
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const buildAppliedSettings = (analysis: SmartNapAnalysis): Partial<NapSettings> => ({
    dur: analysis.recommendedProfile.durationMin,
    amb: analysis.recommendedProfile.ambient,
    mus: analysis.recommendedProfile.music,
    wake: analysis.recommendedProfile.wake,
    noiseShield: analysis.recommendedProfile.noiseShield,
    latencyMin: analysis.recommendedProfile.latencyMin,
    breathingGuide: analysis.recommendedProfile.breathingGuide,
    vol: analysis.recommendedProfile.recommendedVolume,
  });

  const shieldLabel = (val: 'off' | 'balanced' | 'heavy') =>
    val === 'heavy'
      ? en
        ? 'Heavy Noise Shield'
        : 'Escudo Ruido Intenso'
      : val === 'balanced'
        ? en
          ? 'Balanced Shield'
          : 'Escudo Equilibrado'
        : en
          ? 'Off'
          : 'Apagado';

  return (
    <section
      aria-labelledby="smart-nap-heading"
      className="rounded-3xl border border-[var(--nap-line)] bg-[var(--nap-card)] p-4 sm:p-5 shadow-sm backdrop-blur-md"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 id="smart-nap-heading" className="text-lg font-medium text-[var(--nap-ink)]">
            {en ? 'Smart Nap · J-Companion' : 'Smart Nap · Acompañante J-Companion'}
          </h2>
          <p className="font-ui mt-0.5 text-xs text-[var(--nap-mute)]">
            {en
              ? 'JAE Custom companion tending nap cycles, hour reservoir, and active-only room shielding.'
              : 'Acompañante JAE Custom para ciclos de descanso, contenedor de horas y resguardo activo solo al dormir.'}
          </p>
        </div>

        <button
          type="button"
          onClick={handleSampleRoomNoise}
          disabled={isSamplingMic}
          className="font-ui inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--nap-line)] px-3 text-xs font-medium text-[var(--nap-ink)] transition hover:border-[var(--nap-acc)] disabled:opacity-50"
        >
          <Mic className="h-3.5 w-3.5 text-[#c9a45c]" aria-hidden="true" />
          <span>
            {isSamplingMic
              ? en
                ? 'Listening (2s)…'
                : 'Midiendo (2s)…'
              : input.ambientDbEstimate !== null
                ? `${input.ambientDbEstimate} dBA`
                : en
                  ? 'Sample Room dB'
                  : 'Medir ruido (2s)'}
          </span>
        </button>
      </div>

      {/* Age-Based Pediatric Nap Calculator */}
      <PediatricNapCalculator
        lang={lang}
        onApplyProfile={(partial, startImmediately) =>
          onApplyRecommendation(partial, startImmediately)
        }
      />

      {/* Nap Reservoir, Kaleidoscope & Efficiency Bench */}
      <div className="mt-4">
        <SmartNapEfficiencyDashboard
          history={history}
          lang={lang}
          dailyGoalMin={dailyGoalMin}
          currentSettings={currentSettings}
          resolvedTheme={resolvedTheme}
          mode={mode}
          audioEngine={audioEngine}
          onApplyOptimalPreset={(partial) => onApplyRecommendation(partial, false)}
        />
      </div>

      {/* Active-Only Shield Check Drawer (collapsed outside active rest prep) */}
      <div className="mt-4 border-t border-[var(--nap-line)] pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="font-ui flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.06em] text-[var(--nap-ink)]">
              <Shield className="h-3.5 w-3.5 text-[#c9a45c]" aria-hidden="true" />
              <span>
                {en
                  ? 'J-Companion Shield Check (Active Rest Only)'
                  : 'Chequeo de Resguardo (Solo al preparar descanso)'}
              </span>
            </span>
            <p className="font-ui mt-0.5 text-xs text-[var(--nap-mute)]">
              {isShieldCheckOpen
                ? en
                  ? 'Review room openings and noise vectors strictly for this session, then close when resting.'
                  : 'Revisa aberturas y ruidos solo para esta siesta; el resto del tiempo permanece en calma.'
                : en
                  ? 'Kept tucked away outside rest hours so you stay focused on calm cycles rather than risks.'
                  : 'Permanece cerrado fuera del descanso para no pensar en riesgos ni vulnerabilidades de más.'}
            </p>
          </div>

          <button
            type="button"
            data-testid="toggle-shield-check-btn"
            aria-expanded={isShieldCheckOpen}
            onClick={() => setIsShieldCheckOpen((v) => !v)}
            className={`font-ui inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl border px-3.5 text-xs font-medium transition ${
              isShieldCheckOpen ? SEL_BTN : UNSEL_BTN
            }`}
          >
            <span>
              {isShieldCheckOpen
                ? en
                  ? 'Close Shield Check'
                  : 'Cerrar chequeo'
                : en
                  ? 'Open Shield Check'
                  : 'Abrir chequeo de resguardo'}
            </span>
            {isShieldCheckOpen ? (
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
        </div>

        {isShieldCheckOpen && (
          <div data-testid="shield-check-panel" className="mt-3.5 space-y-3.5">
        <div>
          <span className="font-ui block text-xs font-medium text-[var(--nap-mute)]">
            {en ? 'Room Conformation' : 'Tipo y conformación del cuarto'}
          </span>
          <div className="mt-1.5 flex flex-wrap gap-2">
            {(
              [
                { id: 'bedroom', es: 'Dormitorio', en: 'Bedroom' },
                { id: 'living_room', es: 'Sala / Living', en: 'Living Room' },
                { id: 'office', es: 'Oficina / Estudio', en: 'Office / Studio' },
                { id: 'transit', es: 'Hotel / Tránsito', en: 'Transit / Hotel' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                aria-pressed={input.roomType === opt.id}
                onClick={() => setInput((p) => ({ ...p, roomType: opt.id as RoomConformationType }))}
                className={`min-h-[44px] rounded-full border px-3.5 text-xs transition ${
                  input.roomType === opt.id ? SEL_BTN : UNSEL_BTN
                }`}
              >
                {en ? opt.en : opt.es}
              </button>
            ))}
          </div>
        </div>

        <div>
          <span className="font-ui block text-xs font-medium text-[var(--nap-mute)]">
            {en ? 'Disturbing Noise Vectors' : 'Ruidos o escenarios perturbadores'}
          </span>
          <div className="mt-1.5 flex flex-wrap gap-2">
            {(
              [
                { id: 'traffic', es: 'Tráfico / Calle', en: 'Street / Traffic' },
                { id: 'voices', es: 'Voces / Pasillo', en: 'Voices / Hallway' },
                { id: 'construction', es: 'Golpes / Obras', en: 'Heavy Impacts' },
                { id: 'appliances', es: 'Electrodomésticos', en: 'Appliances' },
                { id: 'quiet', es: 'Entorno calmo', en: 'Calm Room' },
              ] as const
            ).map((opt) => {
              const selected = input.noiseSources.includes(opt.id);
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => toggleNoiseSource(opt.id)}
                  className={`min-h-[44px] rounded-full border px-3.5 text-xs transition ${
                    selected ? SEL_BTN : UNSEL_BTN
                  }`}
                >
                  {en ? opt.en : opt.es}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <span className="font-ui block text-xs font-medium text-[var(--nap-mute)]">
              {en ? 'Windows & Doors' : 'Aberturas y sellado'}
            </span>
            <div className="mt-1.5 flex flex-col gap-1.5">
              {(
                [
                  { id: 'unsealed_window', es: 'Ventana expuesta', en: 'Unsealed window' },
                  { id: 'thin_door', es: 'Puerta delgada', en: 'Thin door' },
                  { id: 'blackout_sealed', es: 'Blackout / Sellada', en: 'Blackout sealed' },
                  { id: 'open_plan', es: 'Espacio abierto', en: 'Open plan' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={input.openings === opt.id}
                  onClick={() => setInput((p) => ({ ...p, openings: opt.id as RoomOpeningType }))}
                  className={`font-ui min-h-[40px] rounded-xl border px-3 text-left text-xs transition ${
                    input.openings === opt.id ? SEL_BTN : UNSEL_BTN
                  }`}
                >
                  {en ? opt.en : opt.es}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="font-ui block text-xs font-medium text-[var(--nap-mute)]">
              {en ? 'Lighting' : 'Iluminación'}
            </span>
            <div className="mt-1.5 flex flex-col gap-1.5">
              {(
                [
                  { id: 'bright_sunlight', es: 'Luz directa', en: 'Direct daylight' },
                  { id: 'dim', es: 'Penumbra', en: 'Dim light' },
                  { id: 'dark', es: 'Oscuridad total', en: 'Pitch dark' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={input.lighting === opt.id}
                  onClick={() => setInput((p) => ({ ...p, lighting: opt.id as LightLevelType }))}
                  className={`font-ui min-h-[40px] rounded-xl border px-3 text-left text-xs transition ${
                    input.lighting === opt.id ? SEL_BTN : UNSEL_BTN
                  }`}
                >
                  {en ? opt.en : opt.es}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="font-ui block text-xs font-medium text-[var(--nap-mute)]">
              {en ? 'Airflow & Thermal' : 'Clima y corrientes'}
            </span>
            <div className="mt-1.5 flex flex-col gap-1.5">
              {(
                [
                  { id: 'temperate', es: 'Templado', en: 'Temperate' },
                  { id: 'warm_humid', es: 'Cálido / Pesado', en: 'Warm / Stuffy' },
                  { id: 'drafty_cold', es: 'Corriente fría', en: 'Drafty / Cool' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={input.thermal === opt.id}
                  onClick={() => setInput((p) => ({ ...p, thermal: opt.id as ThermalStateType }))}
                  className={`font-ui min-h-[40px] rounded-xl border px-3 text-left text-xs transition ${
                    input.thermal === opt.id ? SEL_BTN : UNSEL_BTN
                  }`}
                >
                  {en ? opt.en : opt.es}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div>
          <label
            htmlFor="smart-nap-notes"
            className="font-ui block text-xs font-medium text-[var(--nap-mute)]"
          >
            {en ? 'Room details or concerns (optional)' : 'Detalles o puntos vulnerables de la sala (opcional)'}
          </label>
          <input
            id="smart-nap-notes"
            type="text"
            maxLength={280}
            value={input.customNotes}
            onChange={(e) => setInput((p) => ({ ...p, customNotes: e.target.value }))}
            placeholder={
              en
                ? 'e.g. Bed near avenue window, hallway footsteps…'
                : 'Ej. Cama junto a ventana a la calle, pasos en el pasillo…'
            }
            className="font-ui mt-1 min-h-[44px] w-full rounded-xl border border-[var(--nap-line)] bg-transparent px-3.5 text-sm text-[var(--nap-ink)] placeholder:text-[var(--nap-mute)] focus:border-[var(--nap-acc)] focus:outline-none"
          />
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="font-ui flex items-start gap-2 rounded-2xl border border-[#b6564c]/60 bg-[#b6564c]/12 px-3.5 py-2.5 text-xs text-[var(--nap-ink)]"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#b6564c]" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        <button
          type="button"
          onClick={handleAnalyze}
          disabled={isAnalyzing}
          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-[#5c6b4e] px-5 py-3 text-base font-medium text-white shadow-sm transition hover:opacity-95 disabled:opacity-60 dark:bg-[#9fb08e] dark:text-[#1d1c19]"
        >
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          <span>
            {isAnalyzing
              ? en
                ? 'Analyzing room shield…'
                : 'Evaluando resguardo de sala…'
              : en
                ? 'Analyze Room with J-Companion AI'
                : 'Analizar sala con J-Companion IA'}
          </span>
        </button>
          </div>
        )}
      </div>

      {/* Structured AI Companion Results (shown inside active check or when recently generated) */}
      {isShieldCheckOpen && lastAnalysis && (
        <div className="mt-5 space-y-3 border-t border-[var(--nap-line)] pt-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-[#c9a45c]" aria-hidden="true" />
              <span className="text-sm font-semibold text-[var(--nap-ink)]">
                {en ? 'JAE Custom Room Assessment' : 'Diagnóstico JAE Custom'}
              </span>
            </div>
            <span className="font-ui text-xs tabular-nums text-[var(--nap-mute)]">
              {en ? 'Vulnerability Index:' : 'Vulnerabilidad:'} {lastAnalysis.vulnerabilityScore}/100 ·{' '}
              {lastAnalysis.shieldLevel === 'high'
                ? en
                  ? 'High Shield Needed'
                  : 'Protección Alta'
                : lastAnalysis.shieldLevel === 'moderate'
                  ? en
                    ? 'Moderate Risk'
                    : 'Riesgo Moderado'
                  : en
                    ? 'Calm Sanctuary'
                    : 'Entorno Estable'}
            </span>
          </div>

          <p className="text-sm leading-relaxed text-[var(--nap-ink)]">
            {lastAnalysis.overallVerdict}
          </p>

          {lastAnalysis.roomVulnerabilities.length > 0 && (
            <ul className="divide-y divide-[var(--nap-line)]">
              {lastAnalysis.roomVulnerabilities.map((vuln, idx) => (
                <li key={`${vuln.area}-${idx}`} className="py-2.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="text-sm font-medium text-[var(--nap-ink)]">{vuln.area}</span>
                    <span
                      className={`font-ui text-xs font-medium ${
                        vuln.riskLevel === 'high'
                          ? 'text-[#b6564c]'
                          : vuln.riskLevel === 'medium'
                            ? 'text-[#9e7426] dark:text-[#d8b16a]'
                            : 'text-[#5c6b4e] dark:text-[#b9c9a8]'
                      }`}
                    >
                      {vuln.riskLevel === 'high'
                        ? en
                          ? 'High Risk'
                          : 'Riesgo Alto'
                        : vuln.riskLevel === 'medium'
                          ? en
                            ? 'Medium Risk'
                            : 'Riesgo Medio'
                          : en
                            ? 'Low Risk'
                            : 'Riesgo Bajo'}
                    </span>
                  </div>
                  <p className="font-ui mt-0.5 text-xs text-[var(--nap-mute)]">{vuln.finding}</p>
                  <p className="font-ui mt-1 text-xs text-[var(--nap-ink)]">
                    <span className="font-medium text-[#5c6b4e] dark:text-[#b9c9a8]">
                      {en ? 'Action:' : 'Mitigación:'}
                    </span>{' '}
                    {vuln.mitigation}
                  </p>
                </li>
              ))}
            </ul>
          )}

          {/* Recommended Sound Shield Profile */}
          <div className="border-t border-[var(--nap-line)] pt-3">
            <div className="flex items-center gap-2 text-xs font-medium text-[var(--nap-mute)] font-ui">
              <Volume2 className="h-3.5 w-3.5 text-[#c9a45c]" aria-hidden="true" />
              <span>
                {en ? 'Recommended Acoustic Cocoon' : 'Escudo acústico recomendado'}
              </span>
            </div>

            <p className="font-ui mt-1 text-xs leading-relaxed text-[var(--nap-ink)]">
              {getAmbientLabel(lastAnalysis.recommendedProfile.ambient, lang)} ·{' '}
              {getMusicLabel(lastAnalysis.recommendedProfile.music, lang)} ·{' '}
              {shieldLabel(lastAnalysis.recommendedProfile.noiseShield)} ·{' '}
              {lastAnalysis.recommendedProfile.durationMin} min ·{' '}
              {lastAnalysis.recommendedProfile.recommendedVolume}% ·{' '}
              {getWakeLabel(lastAnalysis.recommendedProfile.wake, lang)}
            </p>

            {lastAnalysis.recommendedProfile.maskingStrategy && (
              <p className="font-ui mt-1 text-xs text-[var(--nap-mute)]">
                {lastAnalysis.recommendedProfile.maskingStrategy}
              </p>
            )}

            {lastAnalysis.companionNote && (
              <p className="mt-2 text-xs italic text-[var(--nap-mute)]">
                “{lastAnalysis.companionNote}”
              </p>
            )}

            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => onApplyRecommendation(buildAppliedSettings(lastAnalysis), false)}
                className="font-ui flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[var(--nap-line)] px-4 text-xs font-medium text-[var(--nap-ink)] transition hover:border-[var(--nap-acc)]"
              >
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{en ? 'Apply Profile' : 'Aplicar configuración'}</span>
              </button>

              <button
                type="button"
                onClick={() => onApplyRecommendation(buildAppliedSettings(lastAnalysis), true)}
                className="font-ui flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#c9a45c] px-4 text-xs font-semibold text-[#151419] transition hover:bg-[#d6b36c]"
              >
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{en ? 'Apply & Start Shielded Nap' : 'Aplicar e iniciar siesta'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
