import { ArrowRight, CheckCircle2, Globe, History, Mail, ShieldCheck, Sparkles, UserCheck } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import {
  validateBioAccessEmails,
  type AppLanguage,
  type BioAccessSession,
} from '../utils/napLogic';

interface LandingBioAccessProps {
  lang: AppLanguage;
  existingSession: BioAccessSession | null;
  accessLogCount: number;
  onToggleLanguage: () => void;
  onConfirmAccess: (payload: { email: string; name: string }) => void;
  onContinueExisting: () => void;
  onOpenMiniApp?: () => void;
}

export function LandingBioAccess({
  lang,
  existingSession,
  accessLogCount,
  onToggleLanguage,
  onConfirmAccess,
  onContinueExisting,
  onOpenMiniApp,
}: LandingBioAccessProps) {
  const en = lang === 'en';
  const [name, setName] = useState(existingSession?.name ?? '');
  const [email, setEmail] = useState('');
  const [confirmEmail, setConfirmEmail] = useState('');
  const [errorReason, setErrorReason] = useState<'empty' | 'invalid_email' | 'mismatch' | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const result = validateBioAccessEmails(email, confirmEmail);
    if (!result.valid) {
      setErrorReason(result.reason ?? 'invalid_email');
      return;
    }
    setErrorReason(null);
    onConfirmAccess({
      email: result.normalizedEmail,
      name: name.trim().slice(0, 48),
    });
  };

  const errorMessage =
    errorReason === 'empty'
      ? en
        ? 'Please enter and confirm your email address.'
        : 'Por favor ingresa y confirma tu correo electrónico.'
      : errorReason === 'invalid_email'
        ? en
          ? 'Enter a valid email address (example@domain.com).'
          : 'Ingresa un correo electrónico válido (ejemplo@dominio.com).'
        : errorReason === 'mismatch'
          ? en
            ? 'Email addresses do not match. Verify both fields.'
            : 'Los correos no coinciden. Verifica ambos campos.'
          : null;

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#151419] text-[#efe9dc]">
      {/* Warm golden & starry nocturnal atmosphere */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(201,164,92,0.22),transparent_55%),radial-gradient(circle_at_80%_75%,rgba(111,127,96,0.20),transparent_60%)]"
      />

      <main className="relative z-10 mx-auto max-w-6xl px-4 py-4 sm:px-6 sm:py-8">
        {/* Top minimal header */}
        <div className="mb-5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[#c9a45c]/40 bg-[#c9a45c]/15 text-[#f4d793]">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-semibold tracking-tight text-[#efe9dc]">Google Nap</p>
              <p className="font-ui text-[11px] text-[#a39d8d]">
                by JAE Custom · {en ? 'Single-file web app' : 'App web de archivo único'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {accessLogCount > 0 && (
              <span className="font-ui hidden items-center gap-1.5 rounded-xl border border-[#3b3832] bg-[#24221e]/90 px-3 py-1.5 text-xs text-[#c9a45c] sm:inline-flex">
                <History className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {accessLogCount} {en ? 'accesses logged' : 'ingresos guardados'}
                </span>
              </span>
            )}

            <button
              type="button"
              onClick={onToggleLanguage}
              aria-label={en ? 'Cambiar idioma a Español' : 'Switch language to English'}
              className="font-ui inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#3b3832] bg-[#24221e]/90 px-3 text-xs font-medium text-[#efe9dc] transition hover:border-[#c9a45c]"
            >
              <Globe className="h-3.5 w-3.5 text-[#c9a45c]" aria-hidden="true" />
              <span>{lang.toUpperCase()}</span>
            </button>
          </div>
        </div>

        {/* Portada Hero Grid */}
        <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12 lg:gap-8">
          {/* Left: Official Cover Artwork (un-cropped full aspect) */}
          <div className="lg:col-span-5">
            <div className="mx-auto max-w-sm overflow-hidden rounded-3xl border border-[#c9a45c]/35 bg-[#0f0f15] shadow-[0_24px_60px_rgba(0,0,0,0.65)]">
              <img
                src="/assets/aistudio/Gemini_Generated_Image_gl1ctygl1ctygl1c_2b32eafd.jpeg"
                alt="Google Nap by JAE Custom — Created by Jason Dal Bon"
                className="h-auto w-full object-contain"
              />
            </div>
          </div>

          {/* Right: Editorial Quote + Simple Email-Confirmation BioAccess */}
          <div className="space-y-5 lg:col-span-7">
            <div className="space-y-3">
              <p className="font-ui text-xs font-medium uppercase tracking-[0.14em] text-[#c9a45c]">
                {en
                  ? 'Rest in Peace · Procedural Acoustic Sanctuary'
                  : 'Santuario de Descanso · Audio Procedural Web Audio'}
              </p>

              <blockquote className="text-2xl font-normal leading-snug text-[#f7f2e8] sm:text-3xl">
                “This is Google Nap. The app that takes care of you when you are taking a nap.”
              </blockquote>

              <p className="font-ui text-sm leading-relaxed text-[#b9b2a2]">
                {en
                  ? 'Zero-dependency sleep and power-nap companion: real-time Pink 1/f, Brown, Rain, Ocean LFO & Theta/Alpha/Delta synthesis, 4-7-8 parasympathetic breathing guidance, custom MP3 wake tones, and local-first telemetry.'
                  : 'Compañero de siestas y descanso sin dependencias externas: síntesis en tiempo real de Lluvia, Océano LFO, Ruido Rosa 1/f, Marrón y frecuencias Theta/Alpha/Delta, guía respiratoria 4-7-8, MP3 propio y telemetría local.'}
              </p>
            </div>

            {/* Interactive Intro: How the App Works */}
            <div className="rounded-2xl border border-[#3b3832] bg-[#24221e]/80 p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-ui text-xs font-semibold uppercase tracking-[0.08em] text-[#f4d793]">
                  {en ? 'How to Interact with Google Nap' : 'Cómo usar Google Nap · Intro rápida'}
                </p>
                {onOpenMiniApp && (
                  <button
                    type="button"
                    onClick={onOpenMiniApp}
                    className="font-ui inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-[#c9a45c]/50 px-2.5 text-xs font-medium text-[#f4d793] whitespace-nowrap transition hover:bg-[#c9a45c]/15"
                  >
                    <span>{en ? 'Try Classic HTML Mini-App' : 'Probar Mini-App HTML Clásica'}</span>
                    <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div className="rounded-xl border border-[#3b3832] bg-[#181714]/70 p-2.5">
                  <p className="font-ui text-xs font-semibold text-[#f4d793]">
                    01. {en ? 'Setup & Presets' : 'Configuración y Presets'}
                  </p>
                  <p className="font-ui mt-0.5 text-[11px] leading-relaxed text-[#b9b2a2]">
                    {en
                      ? 'Pick Rain, Ocean, Pink/Brown noise or Theta/Alpha/Delta, tune fade-out & shield, and test live audio before starting.'
                      : 'Elige Lluvia, Océano, Rosa/Marrón o Theta/Alpha/Delta, ajusta fade-out y prueba el sonido antes de dormir.'}
                  </p>
                </div>
                <div className="rounded-xl border border-[#3b3832] bg-[#181714]/70 p-2.5">
                  <p className="font-ui text-xs font-semibold text-[#b9c9a8]">
                    02. {en ? 'Studio HUD & Calibration' : 'Estudio HUD y Calibración'}
                  </p>
                  <p className="font-ui mt-0.5 text-[11px] leading-relaxed text-[#b9b2a2]">
                    {en
                      ? 'Activate 20Hz–20kHz FFT calibration, Delivery Specs, Mother/Father/Adult limits, D3 chain, and Audio Glossary.'
                      : 'Activa la calibración 20Hz–20kHz, Delivery Specs, límites Mamá/Papá/Adulto, Cadena D3 y Glosario técnico.'}
                  </p>
                </div>
                <div className="rounded-xl border border-[#3b3832] bg-[#181714]/70 p-2.5">
                  <p className="font-ui text-xs font-semibold text-[#f4d793]">
                    03. {en ? 'Smart Nap AI & Monitors' : 'Smart Nap IA y Monitores'}
                  </p>
                  <p className="font-ui mt-0.5 text-[11px] leading-relaxed text-[#b9b2a2]">
                    {en
                      ? 'Track duration trends, first-nap Kaleidoscope reservoir hours, and sync multi-brand baby monitors.'
                      : 'Visualiza tendencias de duración, Caleidoscopio del Contenedor y monitores multi-marca locales.'}
                  </p>
                </div>
                <div className="rounded-xl border border-[#3b3832] bg-[#181714]/70 p-2.5">
                  <p className="font-ui text-xs font-semibold text-[#b9c9a8]">
                    04. {en ? 'Classic HTML Mini-App' : 'Mini-App HTML Clásica'}
                  </p>
                  <p className="font-ui mt-0.5 text-[11px] leading-relaxed text-[#b9b2a2]">
                    {en
                      ? 'Run the lightweight single-file HTML5 Google Nap edition right inside the app, complete with stars & PDF downloads.'
                      : 'Ejecuta tu versión HTML5 autocontenida directamente dentro de la app con estrellas y PDFs integrados.'}
                  </p>
                </div>
              </div>
            </div>

            {/* Existing Session Quick Return */}
            {existingSession && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#8b9a7b]/50 bg-[#8b9a7b]/15 p-4">
                <div className="flex items-center gap-2.5">
                  <UserCheck className="h-5 w-5 shrink-0 text-[#b9c9a8]" aria-hidden="true" />
                  <div>
                    <p className="font-ui text-xs font-medium text-[#efe9dc]">
                      {en ? 'Active BioAccess session' : 'Sesión BioAccess activa'}:{' '}
                      <span className="text-[#b9c9a8]">{existingSession.email}</span>
                    </p>
                    <p className="font-ui text-[11px] text-[#a39d8d]">
                      {existingSession.name ? `${existingSession.name} · ` : ''}
                      {en ? 'Session saved in local log history.' : 'Sesión guardada en el historial de accesos.'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onContinueExisting}
                  className="font-ui inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#9fb08e] px-4 text-xs font-semibold text-[#1d1c19] transition hover:opacity-95"
                >
                  <span>{en ? 'Enter App' : 'Volver a la app'}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            )}

            {/* Simple BioAccess Email-Confirmation Card */}
            <section
              aria-labelledby="bioaccess-heading"
              className="rounded-3xl border border-[#3b3832] bg-[#24221e]/90 p-5 shadow-lg backdrop-blur-md"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-[#c9a45c]" aria-hidden="true" />
                  <h1 id="bioaccess-heading" className="text-base font-semibold text-[#f7f2e8]">
                    {en ? 'Simple BioAccess · Email Registration' : 'BioAccess Simple · Registro por correo'}
                  </h1>
                </div>
                <span className="font-ui text-[11px] text-[#a39d8d]">
                  {en ? 'Stored in local Access Log' : 'Guardado en Log History local'}
                </span>
              </div>

              <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-3">
                <div>
                  <label
                    htmlFor="bio-name"
                    className="font-ui block text-xs font-medium text-[#b9b2a2]"
                  >
                    {en ? 'Name (optional)' : 'Nombre (opcional)'}
                  </label>
                  <input
                    id="bio-name"
                    type="text"
                    maxLength={48}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={en ? 'e.g. Jason Dal Bon' : 'Ej. Jason Dal Bon'}
                    className="font-ui mt-1 min-h-[44px] w-full rounded-xl border border-[#3b3832] bg-[#181714] px-3.5 text-sm text-[#efe9dc] placeholder:text-[#7c776b] focus:border-[#c9a45c] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="bio-email"
                      className="font-ui block text-xs font-medium text-[#b9b2a2]"
                    >
                      {en ? 'Email address' : 'Correo electrónico'}
                    </label>
                    <div className="relative mt-1">
                      <Mail
                        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7c776b]"
                        aria-hidden="true"
                      />
                      <input
                        id="bio-email"
                        type="email"
                        required
                        autoComplete="email"
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          if (errorReason) setErrorReason(null);
                        }}
                        placeholder="tu@correo.com"
                        className="font-ui min-h-[44px] w-full rounded-xl border border-[#3b3832] bg-[#181714] pl-9 pr-3 text-sm text-[#efe9dc] placeholder:text-[#7c776b] focus:border-[#c9a45c] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="bio-email-confirm"
                      className="font-ui block text-xs font-medium text-[#b9b2a2]"
                    >
                      {en ? 'Confirm email address' : 'Confirmar correo'}
                    </label>
                    <div className="relative mt-1">
                      <CheckCircle2
                        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7c776b]"
                        aria-hidden="true"
                      />
                      <input
                        id="bio-email-confirm"
                        type="email"
                        required
                        autoComplete="email"
                        value={confirmEmail}
                        onChange={(e) => {
                          setConfirmEmail(e.target.value);
                          if (errorReason) setErrorReason(null);
                        }}
                        placeholder="tu@correo.com"
                        className="font-ui min-h-[44px] w-full rounded-xl border border-[#3b3832] bg-[#181714] pl-9 pr-3 text-sm text-[#efe9dc] placeholder:text-[#7c776b] focus:border-[#c9a45c] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                {errorMessage && (
                  <p role="alert" className="font-ui rounded-xl border border-[#b6564c]/60 bg-[#b6564c]/15 px-3 py-2 text-xs text-[#f6b8b2]">
                    {errorMessage}
                  </p>
                )}

                <button
                  type="submit"
                  className="font-ui flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-[#c9a45c] px-5 py-3 text-sm font-semibold text-[#151419] shadow-sm transition hover:bg-[#d6b36c] active:scale-[0.99]"
                >
                  <span>
                    {en ? 'Confirm email & enter Google Nap' : 'Confirmar correo y entrar a Google Nap'}
                  </span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </form>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
