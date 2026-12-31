import {
  DEFAULT_SOUND_ENHANCER,
  DSP_ENGINE_SPECS,
  getAmbientLabel,
  getAtmosphereLabel,
  getMusicLabel,
  type AppLanguage,
  type AppMode,
  type NapSettings,
  type NapTelemetry,
  type SoundEnhancerConfig,
} from './napLogic';

export type SignalChainStageId = 'input' | 'mix' | 'enhance' | 'output';

export interface SignalChainStageDoc {
  id: SignalChainStageId;
  stepNum: string;
  codeTag: string;
  esTitle: string;
  enTitle: string;
  esSubtitle: string;
  enSubtitle: string;
  esMechanism: string;
  enMechanism: string;
  esPerceptualWhy: string;
  enPerceptualWhy: string;
  esExample: string;
  enExample: string;
  nodes: string[];
}

export const SIGNAL_CHAIN_STAGES: ReadonlyArray<SignalChainStageDoc> = [
  {
    id: 'input',
    stepNum: '01',
    codeTag: 'INPUT',
    esTitle: 'Síntesis Procedural & Entrada',
    enTitle: 'Procedural Synthesis & Input',
    esSubtitle: 'Audio vivo sin bucles repetitivos',
    enSubtitle: 'Live real-time audio with zero static loops',
    esMechanism:
      'Genera lluvia (Biquad Bandpass fc=1800 Hz, Q=0.4), océano (integrador leaky + LFO 0.1 Hz), ruido rosa 1/f (filtro Paul Kellet 7 polos), binaural estéreo (180/186 Hz Theta y 200/210 Hz Alpha), Delta 174 Hz, nanas pentatónicas y clips locales decodificados.',
    enMechanism:
      'Synthesizes rain (Biquad Bandpass fc=1800 Hz, Q=0.4), ocean (leaky integrator + 0.1 Hz LFO), 1/f pink noise (7-pole Paul Kellet IIR), stereo dual oscillators (180/186 Hz Theta & 200/210 Hz Alpha), 174 Hz drone, pentatonic lullabies, and decoded local clips.',
    esPerceptualWhy:
      'Lo procedural no es un archivo grabado que se corta ni cansa al oído: ocurre continuamente en tu dispositivo con privacidad total.',
    enPerceptualWhy:
      'Procedural audio never loops awkwardly: it unfolds continuously inside your device with zero cloud dependency.',
    esExample:
      'Escena de película o lugar + archivo opcional -> entra al bus pre-maestro junto con la capa de atmósfera (Bosque, Lluvia u Océano).',
    enExample:
      'Movie/place cue + optional clip -> feeds the pre-master bus alongside the Forest, Rain, or Ocean atmosphere layer.',
    nodes: ['preMasterBus', 'Biquad Bandpass', 'Leaky Integrator', 'Dual Osc L/R', 'AudioBuffer'],
  },
  {
    id: 'mix',
    stepNum: '02',
    codeTag: 'MIX',
    esTitle: 'Esculpido Espectral & Calma',
    enTitle: 'Spectral Carving & Calm Slope',
    esSubtitle: 'Quitar lo punzudo devuelve calidez natural',
    enSubtitle: 'Softening harsh peaks restores warm comfort',
    esMechanism:
      'Cadena en serie: Pasa-altos subgrave (20–240 Hz, Q=0.65) + Filtro Peaking anti-zumbido en 100 Hz (Q=1.3, hasta -9.5 dB) + Low-Shelf de calidez en 225 Hz (+4.2 dB) + Peaking anti-punzudo en 2750 Hz (Q=0.85, hasta -10.7 dB) + Pasa-bajos calmo.',
    enMechanism:
      'Series filter bank: Sub-rumble Highpass (20–240 Hz, Q=0.65) + 100 Hz Peaking Anti-Buzz (Q=1.3, up to -9.5 dB) + 225 Hz Low-Shelf Warmth (+4.2 dB) + 2750 Hz Peaking De-Harsh (Q=0.85, up to -10.7 dB) + Calm Lowpass ceiling.',
    esPerceptualWhy:
      'En codificación perceptual, al atenuar frecuencias punzantes alrededor de 2–2.7 kHz y limpiar el zumbido de 100 Hz, la pendiente hacia 225–500 Hz entrega calma inmediata para bebé y cuidadores.',
    enPerceptualWhy:
      'In perceptual audio design, attenuating piercing 2–2.7 kHz transients and 100 Hz hum naturally elevates 225–500 Hz warmth without raising overall volume.',
    esExample:
      'Botones "Menos punzudo", "Más calmo" y "Sin tanto zumbido" ajustan al instante los filtros Biquad en vivo.',
    enExample:
      'Instant "Less sharp", "Calmer", and "Less buzz" actions retune these live Biquad filter stages smoothly.',
    nodes: ['Highpass Sub', 'Peaking 100Hz', 'LowShelf 225Hz', 'DeHarsh 2750Hz', 'Calm Lowpass'],
  },
  {
    id: 'enhance',
    stepNum: '03',
    codeTag: 'ENHANCE / SUM',
    esTitle: 'Modulación LFO & Límites Perceptuales',
    enTitle: 'LFO Drift & Perceptual Listener Limits',
    esSubtitle: 'Respiración orgánica según Madre, Padre o Adulto',
    enSubtitle: 'Organic cadence calibrated for Mother, Father, or Adult',
    esMechanism:
      'Un modulador LFO lento (oscilador seno o triángulo de 6 a 45 s por ciclo) modula variationGain dentro del rango LUFS elegido (-36 a -12 LUFS) para evitar monotonía estática y respetar la percepción requerida.',
    enMechanism:
      'A slow LFO modulator (sine or triangle wave running 6–45s cycles) gently shapes variationGain inside the target LUFS window (-36 to -12 LUFS) for organic breathing swells.',
    esPerceptualWhy:
      'Madre y padre necesitan calma profunda sin perder escucha atenta del bebé; el perfil adulto prioriza estabilización grave contra el ruido urbano.',
    enPerceptualWhy:
      'Parents keep calm acoustic beds that preserve baby-cue awareness, while adult rest profiles emphasize steady low-frequency street masking.',
    esExample:
      'Patrones: Continuo fijo, Respiración suave, Deriva orgánica y Marea horizonte (onda triángulo lenta).',
    enExample:
      'Patterns: Steady, Breathing Swell, Organic Drift, and Horizon Tide (slow triangle wave swell).',
    nodes: ['variationLfo', 'variationDepth', 'variationGain', 'LUFS Window', 'Shield Mix'],
  },
  {
    id: 'output',
    stepNum: '04',
    codeTag: 'OUT / PROTECT',
    esTitle: 'Compresor Maestro, Fade-Out & Telemetría',
    enTitle: 'Master Limiter, Fade-Out & Telemetry',
    esSubtitle: 'Protección auditiva + análisis FFT local',
    enSubtitle: 'Hearing-safe ceiling + local FFT spectrum',
    esMechanism:
      'masterGain (con rampa gradual de fade-out de 15–30 s) -> DynamicsCompressor (ratio 6:1, knee 26 dB, ataque 15 ms, techo -1.5 dBTP) -> AnalyserNode (fftSize 128) -> Altavoces.',
    enMechanism:
      'masterGain (with 15–30s gradual ear-protective fade-out) -> DynamicsCompressor (6:1 ratio, 26 dB knee, 15 ms attack, -1.5 dBTP ceiling) -> AnalyserNode (fftSize 128) -> Output.',
    esPerceptualWhy:
      'Evita sobresaltos o cortes bruscos al despertar, alimenta el Caleidoscopio y mide intrusiones sonoras localmente sin enviar audio fuera del dispositivo.',
    enPerceptualWhy:
      'Prevents abrupt wake stops or clipping, drives the live Kaleidoscope & Canvas, and detects room noise spikes purely on-device.',
    esExample:
      'Alarma gradual con Triangle + 2f (campanas suaves), Arpa Cmaj7 o 528 Hz al cierre de la siesta.',
    enExample:
      'Gradual wake chimes use Triangle + 2f bells, Cmaj7 harp, or 528 Hz harmonics at session end.',
    nodes: ['masterGain', 'Fade 15-30s', 'DynamicsCompressor', 'Analyser FFT-128', 'Local Canvas'],
  },
];

export interface FocusModeEducationDoc {
  id: AppMode;
  esTitle: string;
  enTitle: string;
  esRole: string;
  enRole: string;
  esDetail: string;
  enDetail: string;
}

export const FOCUS_MODE_DOCS: ReadonlyArray<FocusModeEducationDoc> = [
  {
    id: 'av',
    esTitle: 'Audio + Visual (AV)',
    enTitle: 'Audio + Visual (AV)',
    esRole: 'Experiencia completa sincronizada',
    enRole: 'Complete synchronized experience',
    esDetail:
      'Combina la cadena procedural Web Audio completa con el anillo temporal, la guía respiratoria 4-7-8 y el Caleidoscopio o Canvas reactivo.',
    enDetail:
      'Combines the full procedural Web Audio chain with the countdown ring, 4-7-8 breathing cue, and reactive Kaleidoscope or Canvas.',
  },
  {
    id: 'audio',
    esTitle: 'Solo Audio (Audio Focus)',
    enTitle: 'Audio Focus Mode',
    esRole: 'Calma de ojos cerrados',
    enRole: 'Closed-eye acoustic sanctuary',
    esDetail:
      'Prioriza el paisaje sonoro y atenúa el brillo visual de la pantalla. Inspirado en cómo el bebé descansa escuchando a su madre con los ojos cerrados, protegido del exceso de luz.',
    enDetail:
      'Prioritizes the soundscape and dims bright visual glare—echoing how a resting baby listens calmly with eyes shut, shielded by steady acoustic warmth.',
  },
  {
    id: 'visual',
    esTitle: 'Solo Visual (Visual Only)',
    enTitle: 'Visual Only Mode',
    esRole: 'Silencio sonoro con ciclos luminosos',
    enRole: 'Silent mode with modulated breath cycles',
    esDetail:
      'Silencia la salida de audio manteniendo los ciclos suaves de respiración, color cálido y luz calmante modulada en el tiempo para acompañar siestas en silencio.',
    enDetail:
      'Mutes speaker output while keeping gentle timed breathing cycles, warm color shifts, and soft light rhythm for quiet rooms.',
  },
];

export interface DspConceptGlossaryItem {
  id: string;
  term: string;
  esSummary: string;
  enSummary: string;
}

export const DSP_CONCEPT_GLOSSARY: ReadonlyArray<DspConceptGlossaryItem> = [
  {
    id: 'biquad_bandpass',
    term: 'Biquad Bandpass & Lowpass',
    esSummary:
      'Filtros digitales IIR de segundo orden. El Bandpass (fc=1800 Hz, Q=0.4) da textura de lluvia; el Lowpass recorta agudos ásperos para cuidar oídos sensibles.',
    enSummary:
      'Second-order IIR filters. Bandpass (fc=1800 Hz, Q=0.4) sculpts natural rain; Lowpass gently rolls off piercing highs.',
  },
  {
    id: 'leaky_integrator',
    term: 'Leaky Integrator (Brown Noise)',
    esSummary:
      'Ecuación li = (li-1 + 0.02w) / 1.02 seguida de filtro pasa-bajos en 650 Hz. Acumula energía grave cálida sin saturar en DC.',
    enSummary:
      'Equation li = (li-1 + 0.02w) / 1.02 plus 650 Hz lowpass. Builds deep warm brown noise without DC drift.',
  },
  {
    id: 'lfo',
    term: 'LFO (Low-Frequency Oscillator)',
    esSummary:
      'Oscilador muy lento (0.1 Hz en océano o ciclos de 6–45 s en Estudio HUD) que modula volumen y filtro como olas suaves para evitar zumbido robótico.',
    enSummary:
      'Ultra-slow oscillator (0.1 Hz for ocean or 6–45s Studio HUD cycles) gently swelling volume so sound feels organic and alive.',
  },
  {
    id: 'dual_osc',
    term: 'Dual Stereo Oscillators (Synergy L/R)',
    esSummary:
      'Dos osciladores sinusoidales separados L/R: 180/186 Hz (Δ 6 Hz Theta) y 200/210 Hz (Δ 10 Hz Alpha), más tono puro Solfeggio 174 Hz.',
    enSummary:
      'Stereo L/R sine oscillator pairs: 180/186 Hz (6 Hz Theta delta) and 200/210 Hz (10 Hz Alpha delta), plus 174 Hz Solfeggio drone.',
  },
  {
    id: 'triangle_2f',
    term: 'Triangle + 2f Harmonics & Cmaj7',
    esSummary:
      'Síntesis de despertar gradual: onda triángulo con su segunda armónica (2f) para campanas suaves, acorde arpegiado Cmaj7 y tono 528 Hz sin sobresaltos.',
    enSummary:
      'Gentle wake chimes combining triangle waves with their 2f overtone, soft Cmaj7 harp arpeggios, and calm 528 Hz harmonics.',
  },
  {
    id: 'gps_telemetry',
    term: 'Top Sound, GPS & Privacy (gnap)',
    esSummary:
      'Top Sound registra qué ambiente logra mejor descanso; GPS (opcional, desactivable) guarda solo lat/lon aproximada del lugar de siesta en tu navegador (localStorage gnap/gnaph/gnaps).',
    enSummary:
      'Top Sound tracks your highest-rated resting bed; optional GPS logs coarse nap coordinates purely inside local browser storage (gnap/gnaph/gnaps).',
  },
  {
    id: 'perceptual_coding',
    term: 'Perceptual Limits & Film/Place Matching',
    esSummary:
      'Permite describir un lugar o escena de película ("lluvia suave en bosque") y aplicar correcciones cariñosas: menos punzudo, más calmo y sin zumbido dentro de límites LUFS seguros.',
    enSummary:
      'Describe a place or movie scene ("soft woodland rain") and apply gentle acoustic fixes—less sharp, calmer, less buzz—within safe LUFS ceilings.',
  },
];

export type DeliverySpecKey =
  | 'format'
  | 'loudness'
  | 'peak'
  | 'stereo'
  | 'listener'
  | 'bandpass';

export interface StudioDeliverySpecDoc {
  id: DeliverySpecKey;
  code: string;
  mutability: 'locked' | 'reactive';
  esTitle: string;
  enTitle: string;
  esRole: string;
  enRole: string;
  esReactsTo: string;
  enReactsTo: string;
  esEngineeringNote: string;
  enEngineeringNote: string;
}

export const STUDIO_DELIVERY_SPEC_DOCS: ReadonlyArray<StudioDeliverySpecDoc> = [
  {
    id: 'format',
    code: 'FORMAT',
    mutability: 'locked',
    esTitle: 'Formato Interno WebAudio 32-bit Float',
    enTitle: 'WebAudio 32-bit Float Internal Format',
    esRole:
      'Procesa todas las capas de sonido en coma flotante de 32 bits dentro del navegador antes de llegar al altavoz.',
    enRole:
      'Processes every sound layer in 32-bit floating-point precision inside the browser before speaker output.',
    esReactsTo:
      'Bloqueado por arquitectura: garantiza cero saturación interna aunque sumes 4 o 5 capas de SFX simultáneas.',
    enReactsTo:
      'Locked by engine design: guarantees zero internal bus clipping even when stacking 4–5 active SFX layers.',
    esEngineeringNote:
      'AudioContext nativo a frecuencia de dispositivo (nominal 48 kHz) con cadena Biquad en serie sin compresión con pérdida.',
    enEngineeringNote:
      'Native AudioContext running at device sample rate (nominal 48 kHz) with lossless serial Biquad routing.',
  },
  {
    id: 'loudness',
    code: 'LOUDNESS',
    mutability: 'reactive',
    esTitle: 'Ventana Objetivo de Sonoridad (LUFS)',
    enTitle: 'Target Loudness Window (LUFS)',
    esRole:
      'Fija el techo de intensidad percibida para que la siesta sea envolvente pero nunca invasiva ni fatigante.',
    enRole:
      'Sets the perceived loudness ceiling so nap beds stay enveloping without ever becoming intrusive or fatiguing.',
    esReactsTo:
      'Cambia en vivo al elegir perfil (Madre/Padre/Adulto), mover el deslizador LUFS o activar Calibración con lectura FFT.',
    enReactsTo:
      'Updates live when switching listener persona, dragging the LUFS ceiling slider, or activating live FFT Calibration.',
    esEngineeringNote:
      'Calibrado entre -36 y -12 LUFS (por defecto -18 LUFS AAA) para preservar márgenes seguros junto al bebé.',
    enEngineeringNote:
      'Calibrated between -36 and -12 LUFS (-18 LUFS AAA default) to preserve gentle sleep-safe acoustic headroom.',
  },
  {
    id: 'peak',
    code: 'PEAK',
    mutability: 'locked',
    esTitle: 'Techo Verdadero de Picos (dBTP)',
    enTitle: 'True-Peak Safety Ceiling (dBTP)',
    esRole:
      'Limita cualquier transiente súbito para proteger oídos sensibles de bebés y adultos frente a sobresaltos.',
    enRole:
      'Clamps sudden acoustic transients so sensitive infant or adult ears never experience harsh peak jumps.',
    esReactsTo:
      'Bloqueado como resguardo de seguridad (-1.5 dBTP) mediante el compresor maestro 6:1 en la etapa OUT.',
    enReactsTo:
      'Safety-locked protection target (-1.5 dBTP) enforced continuously by the 6:1 master DynamicsCompressor.',
    esEngineeringNote:
      'Umbral -16 dB, knee suave de 26 dB y ataque de 15 ms: amortigua picos antes de que alcancen el límite digital.',
    enEngineeringNote:
      '-16 dB threshold, 26 dB soft knee, and 15 ms attack cushion transient peaks well before digital clipping.',
  },
  {
    id: 'stereo',
    code: 'STEREO',
    mutability: 'reactive',
    esTitle: 'Imagen Estéreo (Mid/Side vs Dual L/R)',
    enTitle: 'Stereo Field Imaging (Mid/Side vs Dual L/R)',
    esRole:
      'Equilibra si el sonido envuelve el centro de la habitación o separa frecuencias izquierda/derecha para auriculares.',
    enRole:
      'Balances whether sound anchors the room center or splits Left/Right frequencies for headphone binaural cues.',
    esReactsTo:
      'Cambia automáticamente a Dual L/R cuando eliges Theta 6Hz o Alpha 10Hz, y vuelve a Mid/Side en capas de ambiente.',
    enReactsTo:
      'Switches automatically to Dual L/R on Theta 6Hz or Alpha 10Hz tones, and returns to Mid/Side on room ambient beds.',
    esEngineeringNote:
      'Osciladores L/R dedicados (180/186 Hz y 200/210 Hz) frente a cama estéreo centrada para cuna o altavoz.',
    enEngineeringNote:
      'Dedicated L/R sine oscillators (180/186 Hz & 200/210 Hz) vs room-centered ambient stereo bed for speakers.',
  },
  {
    id: 'listener',
    code: 'LISTENER',
    mutability: 'reactive',
    esTitle: 'Perfil Perceptual de Escucha',
    enTitle: 'Perceptual Listener Role',
    esRole:
      'Adapta la sensibilidad espectral y la cadencia LFO según cuide Madre, Padre o descanse un Adulto solo.',
    enRole:
      'Adapts spectral sensitivity and LFO breathing cadence for Mother, Father, or Adult restorative listening.',
    esReactsTo:
      'Cambia al instante con los botones de perfil y recalibra techo LUFS, corte agudo y patrón de deriva.',
    enReactsTo:
      'Changes immediately with the listener role buttons, updating LUFS ceiling, high-cut softness, and drift cadence.',
    esEngineeringNote:
      'Madre/Padre mantienen claridad para oír al bebé; Adulto refuerza graves estables frente al tráfico urbano.',
    enEngineeringNote:
      'Mother/Father profiles preserve baby-cue awareness; Adult mode deepens low-band urban traffic masking.',
  },
  {
    id: 'bandpass',
    code: 'BANDPASS',
    mutability: 'reactive',
    esTitle: 'Ventana Activa Pasa-Banda (Hz)',
    enTitle: 'Active Bandpass Window (Hz)',
    esRole:
      'Define el pasillo útil de frecuencias: elimina zumbido subgrave abajo y recorta agudos punzantes arriba.',
    enRole:
      'Defines the clean audible corridor: trims sub-rumble buzz below while rolling off piercing treble above.',
    esReactsTo:
      'Cambia en tiempo real con Anti-zumbido, Techo agudo, Calma y los botones Menos punzudo / Más calmo.',
    enReactsTo:
      'Reacts in real time to Anti-Buzz, High Softness, Calmness, and the quick-fix Less sharp / Calmer buttons.',
    esEngineeringNote:
      'Borde inferior = lowCutHz + antiBuzz * 0.42; borde superior = highCutHz * (1 - calma * 0.42) en serie Biquad.',
    enEngineeringNote:
      'Low edge = lowCutHz + antiBuzz * 0.42; high ceiling = highCutHz * (1 - calmness * 0.42) via Biquad filters.',
  },
];

export type StudioHudModuleId = 'delivery_specs' | 'signal_chain_hud' | 'sfx_layers_hud';

export interface StudioModuleChangeEvaluation {
  id: StudioHudModuleId;
  esTitle: string;
  enTitle: string;
  changeMode: 'hybrid_envelope' | 'live_pipeline' | 'dynamic_roster';
  esStatusLabel: string;
  enStatusLabel: string;
  esResemblesChange: string;
  enResemblesChange: string;
  esCalibrationEffect: string;
  enCalibrationEffect: string;
}

export interface StudioThreeModulesSummary {
  stereoModeLabel: 'Mid/Side' | 'Dual L/R';
  reactiveSpecCount: number;
  lockedSpecCount: number;
  calibrationStatusEs: string;
  calibrationStatusEn: string;
  sfxActivationEs: string;
  sfxActivationEn: string;
  modules: StudioModuleChangeEvaluation[];
}

export function evaluateStudioThreeModules(params: {
  settings: NapSettings;
  enhancer?: SoundEnhancerConfig;
  effectiveLowHz: number;
  effectiveHighHz: number;
  estimatedLufs: number;
  sampleRateKhz?: number;
  mode: AppMode;
  calibrationActive: boolean;
  activeLayerCount: number;
}): StudioThreeModulesSummary {
  const {
    settings,
    enhancer = DEFAULT_SOUND_ENHANCER,
    effectiveLowHz,
    effectiveHighHz,
    estimatedLufs,
    sampleRateKhz = 48,
    mode,
    calibrationActive,
    activeLayerCount,
  } = params;

  const stereoModeLabel: 'Mid/Side' | 'Dual L/R' =
    settings.amb === 'binaural' || settings.amb === 'alpha10' ? 'Dual L/R' : 'Mid/Side';

  const reactiveSpecCount = STUDIO_DELIVERY_SPEC_DOCS.filter((s) => s.mutability === 'reactive').length;
  const lockedSpecCount = STUDIO_DELIVERY_SPEC_DOCS.length - reactiveSpecCount;
  const highKhz = (effectiveHighHz / 1000).toFixed(1);

  const calibrationStatusEn = calibrationActive
    ? mode === 'visual'
      ? `Calibration Staged (Silent Visual Mode · ${effectiveLowHz}Hz–${highKhz}kHz)`
      : `Calibration Active · ${estimatedLufs} LUFS @ ${sampleRateKhz}kHz`
    : `Standby Target · ${enhancer.maxLoudnessLufs} LUFS ceiling`;

  const calibrationStatusEs = calibrationActive
    ? mode === 'visual'
      ? `Calibración Lista (Modo Visual Silencioso · ${effectiveLowHz}Hz–${highKhz}kHz)`
      : `Calibración Activa · ${estimatedLufs} LUFS @ ${sampleRateKhz}kHz`
    : `Objetivo en Espera · techo ${enhancer.maxLoudnessLufs} LUFS`;

  const sfxActivationEn = calibrationActive
    ? mode === 'visual'
      ? `Visual-Only Calibration active: ${activeLayerCount} SFX layer(s) remain speaker-muted while Biquad bandpass (${effectiveLowHz}Hz–${highKhz}kHz) and per-layer LUFS offsets stay staged for instant resume.`
      : `Calibration Active under SFX Layers: summing ${activeLayerCount} active bus(es) inside ${effectiveLowHz}Hz–${highKhz}kHz, apportioning headroom below ${enhancer.maxLoudnessLufs} LUFS (peak guard ${enhancer.peakCeilingDbtp} dBTP), and feeding the 20Hz–20kHz FFT meter.`
    : `Standby under SFX Layers: displays target LUFS offsets and Hz bands for ${activeLayerCount} staged layer(s). Activate Calibration to excite the audio bus, lock headroom, and stream live FFT bar energy.`;

  const sfxActivationEs = calibrationActive
    ? mode === 'visual'
      ? `Calibración en Solo Visual activa: ${activeLayerCount} capa(s) SFX permanecen silenciadas en altavoz mientras la ventana Biquad (${effectiveLowHz}Hz–${highKhz}kHz) y sus presupuestos LUFS quedan pre-calibrados.`
      : `Calibración Activa en SFX Layers: suma ${activeLayerCount} bus(es) activos dentro de ${effectiveLowHz}Hz–${highKhz}kHz, reparte margen por debajo de ${enhancer.maxLoudnessLufs} LUFS (tope ${enhancer.peakCeilingDbtp} dBTP) y alimenta el espectro FFT 20Hz–20kHz.`
    : `Modo en Espera en SFX Layers: muestra los offsets LUFS y bandas Hz de ${activeLayerCount} capa(s) preparadas. Activa la Calibración para energizar el bus sonoro, fijar el techo y medir FFT en vivo.`;

  const modules: StudioModuleChangeEvaluation[] = [
    {
      id: 'delivery_specs',
      enTitle: '1. DELIVERY SPECS (Target & Safety Envelope)',
      esTitle: '1. DELIVERY SPECS (Sobre Objetivo y Resguardo)',
      changeMode: 'hybrid_envelope',
      enStatusLabel: `${reactiveSpecCount}/6 live · ${lockedSpecCount} safety-locked`,
      esStatusLabel: `${reactiveSpecCount}/6 en vivo · ${lockedSpecCount} fijos`,
      enResemblesChange: `Partially reactive: LOUDNESS (${enhancer.maxLoudnessLufs} LUFS), LISTENER (${enhancer.listenerPersona}), BANDPASS (${effectiveLowHz}Hz–${highKhz}kHz), and STEREO (${stereoModeLabel}) update live on every preset or slider change, while FORMAT (WebAudio 32f) and PEAK (${enhancer.peakCeilingDbtp} dBTP) stay safety-locked.`,
      esResemblesChange: `Reactivo mixto: LOUDNESS (${enhancer.maxLoudnessLufs} LUFS), PERFIL (${enhancer.listenerPersona}), BANDPASS (${effectiveLowHz}Hz–${highKhz}kHz) y STEREO (${stereoModeLabel}) cambian en vivo con cada ajuste, mientras FORMAT (WebAudio 32f) y PEAK (${enhancer.peakCeilingDbtp} dBTP) permanecen bloqueados por seguridad.`,
      enCalibrationEffect: calibrationActive
        ? `Calibration locks the ${enhancer.maxLoudnessLufs} LUFS target & ${effectiveLowHz}–${highKhz}kHz envelope against live DSP output.`
        : 'Displays static design targets until Calibration engages live bus monitoring.',
      esCalibrationEffect: calibrationActive
        ? `La Calibración verifica el objetivo ${enhancer.maxLoudnessLufs} LUFS y la banda ${effectiveLowHz}–${highKhz}kHz sobre la salida DSP real.`
        : 'Muestra los objetivos de diseño hasta activar la Calibración sobre el bus.',
    },
    {
      id: 'signal_chain_hud',
      enTitle: '2. SIGNAL CHAIN HUD + CALIBRATION',
      esTitle: '2. SIGNAL CHAIN HUD + CALIBRATION',
      changeMode: 'live_pipeline',
      enStatusLabel: calibrationActive ? '4 live stages · FFT LIVE LOCKED' : '4 live stages · Preview LOCKED',
      esStatusLabel: calibrationActive ? '4 etapas en vivo · FFT ACTIVO' : '4 etapas en vivo · Vista LOCKED',
      enResemblesChange: `Fully reflects change: INPUT, MIX (-${enhancer.antiPointyPercent}% sharp / -${enhancer.antiBuzzPercent}% buzz), SUM (${enhancer.variationPattern} ${enhancer.variationDepthPercent}%), and OUT (${effectiveLowHz}Hz–${effectiveHighHz}Hz) update immediately when any Setup or Studio control changes.`,
      esResemblesChange: `Refleja todo cambio al instante: INPUT, MIX (-${enhancer.antiPointyPercent}% punzudo / -${enhancer.antiBuzzPercent}% zumbido), SUM (${enhancer.variationPattern} ${enhancer.variationDepthPercent}%) y OUT (${effectiveLowHz}Hz–${effectiveHighHz}Hz) cambian con cada control.`,
      enCalibrationEffect: calibrationActive
        ? `Calibration switches the 32-band 20Hz–20kHz meter to LIVE LOCKED and updates SYSTEM NOMINAL with live ${estimatedLufs} LUFS @ ${sampleRateKhz}kHz.`
        : 'Shows a sculpted preview slope from your filter percentages until Calibration is activated.',
      esCalibrationEffect: calibrationActive
        ? `La Calibración pasa el medidor de 32 bandas (20Hz–20kHz) a LIVE LOCKED y actualiza SYSTEM NOMINAL con ${estimatedLufs} LUFS @ ${sampleRateKhz}kHz reales.`
        : 'Muestra una curva estimada según tus porcentajes de filtro hasta activar la Calibración.',
    },
    {
      id: 'sfx_layers_hud',
      enTitle: '3. SFX LAYERS - HUD VIEW (Active Bus Roster)',
      esTitle: '3. SFX LAYERS - HUD VIEW (Capas Activas del Bus)',
      changeMode: 'dynamic_roster',
      enStatusLabel: `${activeLayerCount} active bus layer(s)`,
      esStatusLabel: `${activeLayerCount} capa(s) activas en bus`,
      enResemblesChange: `Dynamic roster: rows appear, disappear, and recalculate their LUFS mix offsets & frequency corridors whenever you toggle Ambient, Atmosphere, Lullaby, Noise Shield (${settings.noiseShield}), or attach a Reference Audio clip.`,
      esResemblesChange: `Lista dinámica: las filas aparecen, desaparecen y recalculan sus niveles LUFS y bandas Hz al activar Ambiente, Atmósfera, Nana, Escudo (${settings.noiseShield}) o subir un clip de referencia.`,
      enCalibrationEffect: sfxActivationEn,
      esCalibrationEffect: sfxActivationEs,
    },
  ];

  return {
    stereoModeLabel,
    reactiveSpecCount,
    lockedSpecCount,
    calibrationStatusEs,
    calibrationStatusEn,
    sfxActivationEs,
    sfxActivationEn,
    modules,
  };
}

export interface PerceptualCurvePoint {
  freqHz: number;
  db: number;
  marker?: string;
}

const CURVE_FREQUENCIES = [
  30, 50, 75, 100, 145, 225, 360, 550, 900, 1400, 2100, 2750, 3800, 5500, 8500, 13000,
];

/**
 * Computes approximate perceptual transfer response (in dB) across 30Hz–13kHz
 * reflecting our Web Audio Biquad chain: sub-highpass, 100Hz anti-buzz dip,
 * 225Hz warmth low-shelf, 2750Hz de-harsh peaking cut, and calm lowpass slope.
 */
export function computePerceptualResponseCurve(
  enhancer: SoundEnhancerConfig = DEFAULT_SOUND_ENHANCER,
): PerceptualCurvePoint[] {
  const highpassCutoff = enhancer.lowCutHz + enhancer.antiBuzzPercent * 0.42;
  const buzzDipDb = -(enhancer.antiBuzzPercent / 100) * 9.5;
  const warmthGainDb = (enhancer.warmthPercent / 100) * 4.2;
  const deHarshDb = -(enhancer.antiPointyPercent / 100) * 10.7;
  const calmCeilingHz = Math.max(
    900,
    enhancer.highCutHz * (1 - (enhancer.calmnessPercent / 100) * 0.42),
  );

  return CURVE_FREQUENCIES.map((freqHz) => {
    let db = 0;

    // 1. Sub-rumble highpass rolloff
    if (freqHz < highpassCutoff) {
      const octavesBelow = Math.log2(highpassCutoff / freqHz);
      db -= Math.min(13, octavesBelow * 7.5);
    }

    // 2. 100 Hz peaking anti-buzz bell (Q=1.3)
    const dist100 = Math.abs(Math.log2(freqHz / 100));
    if (dist100 < 0.85) {
      db += buzzDipDb * Math.cos((dist100 / 0.85) * (Math.PI / 2)) ** 2;
    }

    // 3. 225 Hz warmth low-shelf transition
    if (freqHz <= 420) {
      const shelfFactor = freqHz <= 225 ? 1 : Math.max(0, 1 - (freqHz - 225) / 195);
      db += warmthGainDb * shelfFactor;
    }

    // 4. 2750 Hz peaking de-harsh notch (Q=0.85)
    const dist2750 = Math.abs(Math.log2(freqHz / 2750));
    if (dist2750 < 1.05) {
      db += deHarshDb * Math.cos((dist2750 / 1.05) * (Math.PI / 2)) ** 2;
    }

    // 5. Calm lowpass ceiling rolloff
    if (freqHz > calmCeilingHz) {
      const octavesAbove = Math.log2(freqHz / calmCeilingHz);
      db -= Math.min(13.5, octavesAbove * 6.5);
    }

    const clamped = Math.max(-13.5, Math.min(5.5, Math.round(db * 10) / 10));
    let marker: string | undefined;
    if (freqHz === 100) marker = '100Hz';
    else if (freqHz === 225) marker = '225Hz';
    else if (freqHz === 2750) marker = '2.75kHz';
    else if (freqHz === 5500) marker = 'LPF';

    return { freqHz, db: clamped, marker };
  });
}

function toWinAnsiSafe(text: string): string {
  const normalized = text
    .replace(/\u2014|\u2013/g, '-')
    .replace(/\u2018|\u2019/g, "'")
    .replace(/\u201C|\u201D/g, '"')
    .replace(/\u2026/g, '...')
    .replace(/\u2022|\u00B7/g, '*')
    .replace(/\u2192/g, '->')
    .replace(/\u2264/g, '<=')
    .replace(/\u2265/g, '>=')
    .replace(/\u0394/g, 'Delta ')
    .replace(/\u2B50/g, '*');

  let out = '';
  for (let i = 0; i < normalized.length; i++) {
    const code = normalized.charCodeAt(i);
    if (code === 0x0a || code === 0x0d || (code >= 0x20 && code <= 0x7e)) {
      out += normalized[i];
    } else if (code >= 0xa0 && code <= 0xff) {
      out += normalized[i];
    }
    // Strip unsupported emojis / symbols cleanly so PDF text operators remain valid WinAnsi
  }
  return out.replace(/\s+/g, ' ').trim();
}

function escapePdfLiteral(text: string): string {
  const safe = toWinAnsiSafe(text);
  let out = '';
  for (let i = 0; i < safe.length; i++) {
    const ch = safe[i];
    const code = safe.charCodeAt(i);
    if (ch === '\\' || ch === '(' || ch === ')') {
      out += `\\${ch}`;
    } else if (code >= 0x80 && code <= 0xff) {
      out += `\\${code.toString(8).padStart(3, '0')}`;
    } else {
      out += ch;
    }
  }
  return out;
}

function wrapTextLines(text: string, maxChars: number): string[] {
  const clean = toWinAnsiSafe(text);
  if (!clean) return [];
  const words = clean.split(' ');
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxChars) {
      current += ` ${word}`;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export interface PdfExportParams {
  lang: AppLanguage;
  mode: AppMode;
  settings: NapSettings;
  enhancer?: SoundEnhancerConfig;
  telemetry?: NapTelemetry;
  ownerName?: string;
}

export function generateGoogleNapPdfBytes(params: PdfExportParams): Uint8Array {
  const {
    lang,
    mode,
    settings,
    enhancer = DEFAULT_SOUND_ENHANCER,
    telemetry,
    ownerName = 'Jason Dal Bon',
  } = params;
  const en = lang === 'en';

  const pages: string[][] = [];
  let ops: string[] = [];
  let y = 742;

  const startNewPage = () => {
    if (ops.length > 0) pages.push(ops);
    ops = [];
    // Warm editorial header bar on every page
    ops.push('0.96 0.94 0.90 rg');
    ops.push('0 754 612 38 re f');
    ops.push('0.80 0.75 0.65 RG 0.6 w 48 754 m 564 754 l S');
    ops.push('0.23 0.23 0.21 rg');
    ops.push('BT /F2 9 Tf 48 768 Td (Google Nap by JAE Custom - Technical Sound & Signal Chain Guide) Tj ET');
    ops.push(`BT /F1 9 Tf 460 768 Td (${escapePdfLiteral(en ? 'Edition: EN' : 'Edicion: ES')}) Tj ET`);
    // Quiet footer
    ops.push('0.49 0.47 0.42 rg');
    ops.push(
      `BT /F1 8.5 Tf 48 30 Td (${escapePdfLiteral(
        `Created by ${ownerName} · JAE Custom · Dedicated to Jancy & Matilda`,
      )}) Tj ET`,
    );
    y = 724;
  };

  const ensureSpace = (needed: number) => {
    if (y - needed < 58) {
      startNewPage();
    }
  };

  const addHeading = (title: string) => {
    ensureSpace(34);
    y -= 6;
    ops.push('0.36 0.42 0.31 rg');
    ops.push(`BT /F2 13 Tf 48 ${y} Td (${escapePdfLiteral(title)}) Tj ET`);
    y -= 6;
    ops.push('0.79 0.64 0.36 RG 1.0 w 48 ' + y + ' m 564 ' + y + ' l S');
    y -= 14;
  };

  const addSubheading = (title: string) => {
    ensureSpace(22);
    ops.push('0.23 0.23 0.21 rg');
    ops.push(`BT /F2 10.5 Tf 48 ${y} Td (${escapePdfLiteral(title)}) Tj ET`);
    y -= 14;
  };

  const addBody = (text: string, indent = 48, maxChars = 90) => {
    const lines = wrapTextLines(text, maxChars);
    for (const line of lines) {
      ensureSpace(14);
      ops.push('0.28 0.27 0.24 rg');
      ops.push(`BT /F1 9.5 Tf ${indent} ${y} Td (${escapePdfLiteral(line)}) Tj ET`);
      y -= 13;
    }
    y -= 3;
  };

  const addMutedNote = (text: string, indent = 56, maxChars = 86) => {
    const lines = wrapTextLines(text, maxChars);
    for (const line of lines) {
      ensureSpace(13);
      ops.push('0.45 0.43 0.38 rg');
      ops.push(`BT /F1 9 Tf ${indent} ${y} Td (${escapePdfLiteral(line)}) Tj ET`);
      y -= 12;
    }
    y -= 3;
  };

  // --- Page 1: Title, Active Configuration & Signal Chain Stages ---
  startNewPage();

  ops.push('0.23 0.23 0.21 rg');
  ops.push(
    `BT /F2 18 Tf 48 ${y} Td (${escapePdfLiteral(
      en
        ? 'Google Nap - Signal Chain & Acoustic Engineering Manual'
        : 'Google Nap - Manual Tecnico de Cadena de Senal y DSP',
    )}) Tj ET`,
  );
  y -= 20;
  addMutedNote(
    en
      ? `Prepared by ${ownerName} · Single-file web app (HTML5 + local Web Audio DSP, Focus Modes & browser-local telemetry)`
      : `Preparado por ${ownerName} · App web de archivo unico (HTML5 + Web Audio DSP local, Modos de Enfoque y telemetria en navegador)`,
    48,
    92,
  );

  addHeading(en ? '1. Live Session & Studio Chain Snapshot' : '1. Estado Actual de Sesion y Cadena Studio');
  addBody(
    en
      ? `Architecture: Single-file web app executing procedural Web Audio in-browser with local gnap storage (zero cloud audio upload).`
      : `Arquitectura: App web de archivo unico ejecutada con Web Audio procedural en navegador y almacenamiento local gnap (sin carga a la nube).`,
  );
  addBody(
    en
      ? `Active Mode: ${mode.toUpperCase()} | Base Ambient: ${getAmbientLabel(settings.amb, 'en')} | Atmosphere: ${getAtmosphereLabel(settings.atmosphere, 'en')} (${settings.atmosphereVol}%) | Music: ${getMusicLabel(settings.mus, 'en')} | Shield: ${settings.noiseShield} | Latency Buffer: +${settings.latencyMin}m`
      : `Modo Activo: ${mode.toUpperCase()} | Sonido Base: ${getAmbientLabel(settings.amb, 'es')} | Atmosfera: ${getAtmosphereLabel(settings.atmosphere, 'es')} (${settings.atmosphereVol}%) | Musica: ${getMusicLabel(settings.mus, 'es')} | Escudo: ${settings.noiseShield} | Latencia: +${settings.latencyMin}m`,
  );
  addBody(
    en
      ? `Studio Enhancer Profile: ${enhancer.listenerPersona} | Pattern: ${enhancer.variationPattern} (${enhancer.variationDepthPercent}% over ${enhancer.variationCycleSec}s) | Window: ${enhancer.minLoudnessLufs}..${enhancer.maxLoudnessLufs} LUFS | Anti-Sharp: ${enhancer.antiPointyPercent}% | Anti-Buzz: ${enhancer.antiBuzzPercent}% | Calmness: ${enhancer.calmnessPercent}% | High Ceiling: ${enhancer.highCutHz} Hz`
      : `Perfil Estudio: ${enhancer.listenerPersona} | Patron: ${enhancer.variationPattern} (${enhancer.variationDepthPercent}% c/${enhancer.variationCycleSec}s) | Rango: ${enhancer.minLoudnessLufs}..${enhancer.maxLoudnessLufs} LUFS | Anti-Punzudo: ${enhancer.antiPointyPercent}% | Anti-Zumbido: ${enhancer.antiBuzzPercent}% | Calma: ${enhancer.calmnessPercent}% | Corte Agudos: ${enhancer.highCutHz} Hz`,
  );
  if (telemetry) {
    addBody(
      en
        ? `Telemetry Reservoir: ${telemetry.totalNaps} session(s), ${telemetry.totalMinutes} total minutes, Today ${telemetry.todayMinutes} min (${telemetry.goalProgressPercent}% of daily goal), GPS-tagged naps: ${telemetry.geoTaggedCount}.`
        : `Telemetria Local: ${telemetry.totalNaps} sesion(es), ${telemetry.totalMinutes} min totales, Hoy ${telemetry.todayMinutes} min (${telemetry.goalProgressPercent}% de meta), Siestas con GPS: ${telemetry.geoTaggedCount}.`,
    );
  }

  addHeading(en ? '2. Audio Signal Chain Map (INPUT -> MIX -> ENHANCER -> OUT)' : '2. Mapa de Cadena de Senal (INPUT -> MIX -> ENHANCER -> OUT)');
  // Vector Signal Chain Flow Map diagram on Page 1
  ensureSpace(64);
  const boxTop = y - 4;
  const boxBottom = boxTop - 42;
  const boxes = [
    { x: 48, label: '01. INPUT', sub: `${getAmbientLabel(settings.amb, lang).slice(0, 12)}` },
    { x: 181, label: '02. MIX', sub: `-${enhancer.antiPointyPercent}% Sharp` },
    { x: 314, label: '03. ENHANCER', sub: `${enhancer.minLoudnessLufs}..${enhancer.maxLoudnessLufs} LUFS` },
    { x: 447, label: '04. OUT', sub: `${enhancer.peakCeilingDbtp} dBTP` },
  ];
  for (let i = 0; i < boxes.length; i++) {
    const bx = boxes[i];
    ops.push('0.96 0.95 0.92 rg');
    ops.push(`${bx.x} ${boxBottom} 117 42 re f`);
    ops.push('0.36 0.42 0.31 RG 0.8 w ' + `${bx.x} ${boxBottom} 117 42 re S`);
    ops.push('0.23 0.23 0.21 rg');
    ops.push(`BT /F2 9 Tf ${bx.x + 8} ${boxTop - 15} Td (${escapePdfLiteral(bx.label)}) Tj ET`);
    ops.push('0.45 0.43 0.38 rg');
    ops.push(`BT /F1 8 Tf ${bx.x + 8} ${boxTop - 30} Td (${escapePdfLiteral(bx.sub)}) Tj ET`);
    if (i < boxes.length - 1) {
      const arrowY = boxBottom + 21;
      const startX = bx.x + 117;
      const endX = boxes[i + 1].x;
      ops.push(`0.36 0.42 0.31 RG 1.1 w ${startX + 2} ${arrowY} m ${endX - 3} ${arrowY} l S`);
      ops.push(
        `0.36 0.42 0.31 rg ${endX - 2} ${arrowY} m ${endX - 7} ${arrowY + 3} l ${endX - 7} ${arrowY - 3} l f`,
      );
    }
  }
  y = boxBottom - 16;

  for (const stage of SIGNAL_CHAIN_STAGES) {
    ensureSpace(88);
    // Draw a subtle bordered stage card block in PDF
    ops.push('0.97 0.96 0.93 rg');
    ops.push(`48 ${y - 12} 516 18 re f`);
    ops.push('0.80 0.75 0.65 RG 0.5 w 48 ' + (y - 12) + ' 516 18 re S');
    ops.push('0.23 0.23 0.21 rg');
    ops.push(
      `BT /F2 10 Tf 54 ${y - 6} Td (${escapePdfLiteral(
        `${stage.stepNum}. [${stage.codeTag}] ${en ? stage.enTitle : stage.esTitle}`,
      )}) Tj ET`,
    );
    y -= 24;
    addBody(en ? stage.enMechanism : stage.esMechanism, 54, 88);
    addMutedNote(
      `${en ? 'Why it matters:' : 'Por que importa:'} ${en ? stage.enPerceptualWhy : stage.esPerceptualWhy}`,
      54,
      88,
    );
  }

  addHeading(en ? '3. Focus Modes (AV, Audio Focus & Visual Only)' : '3. Modos de Enfoque (AV, Solo Audio y Solo Visual)');
  for (const m of FOCUS_MODE_DOCS) {
    addSubheading(`${en ? m.enTitle : m.esTitle} - ${en ? m.enRole : m.esRole}`);
    addBody(en ? m.enDetail : m.esDetail, 54, 88);
  }

  addHeading(en ? '4. Web Audio DSP Engines & Synthesis Topology' : '4. Motores DSP Web Audio y Topologia de Sintesis');
  for (const spec of DSP_ENGINE_SPECS) {
    addSubheading(`${en ? spec.enName : spec.esName} (${spec.topology})`);
    addMutedNote(spec.params, 54, 88);
  }

  addHeading(en ? '5. Key Concepts Glossary (DSP, Perceptual Coding & Telemetry)' : '5. Glosario de Conceptos Clave (DSP, Codificacion Perceptual y Telemetria)');
  for (const item of DSP_CONCEPT_GLOSSARY) {
    addSubheading(item.term);
    addBody(en ? item.enSummary : item.esSummary, 54, 88);
  }

  addHeading(
    en
      ? '6. Studio HUD Three Modules, Delivery Specs & Calibration Activation'
      : '6. Los Tres Modulos del Estudio HUD, Delivery Specs y Calibracion',
  );
  const studioSummary = evaluateStudioThreeModules({
    settings,
    enhancer,
    effectiveLowHz: Math.round(enhancer.lowCutHz + enhancer.antiBuzzPercent * 0.42),
    effectiveHighHz: Math.max(
      900,
      Math.round(enhancer.highCutHz * (1 - (enhancer.calmnessPercent / 100) * 0.42)),
    ),
    estimatedLufs: enhancer.maxLoudnessLufs,
    sampleRateKhz: 48,
    mode,
    calibrationActive: true,
    activeLayerCount: [
      settings.amb !== 'none',
      settings.atmosphere !== 'none',
      settings.mus !== 'none',
      settings.noiseShield !== 'off',
      Boolean(enhancer.customRefActive && enhancer.sceneFileName),
    ].filter(Boolean).length,
  });
  for (const mod of studioSummary.modules) {
    addSubheading(`${en ? mod.enTitle : mod.esTitle} (${en ? mod.enStatusLabel : mod.esStatusLabel})`);
    addBody(en ? mod.enResemblesChange : mod.esResemblesChange, 54, 88);
    addMutedNote(en ? mod.enCalibrationEffect : mod.esCalibrationEffect, 54, 88);
  }
  for (const spec of STUDIO_DELIVERY_SPEC_DOCS) {
    addSubheading(`${spec.code} - ${en ? spec.enTitle : spec.esTitle} [${spec.mutability.toUpperCase()}]`);
    addBody(`${en ? spec.enRole : spec.esRole} ${en ? spec.enReactsTo : spec.esReactsTo}`, 54, 88);
  }

  if (ops.length > 0) pages.push(ops);

  // Assemble deterministic %PDF-1.4 document with valid xref table
  const objects: string[] = [];
  // 1: Catalog, 2: Pages, 3: F1 Helvetica, 4: F2 Helvetica-Bold
  objects.push('<< /Type /Catalog /Pages 2 0 R >>');
  const pageObjNums: number[] = [];
  const nextObjStart = 5;
  for (let i = 0; i < pages.length; i++) {
    pageObjNums.push(nextObjStart + i * 2);
  }
  objects.push(
    `<< /Type /Pages /Kids [${pageObjNums.map((n) => `${n} 0 R`).join(' ')}] /Count ${pages.length} >>`,
  );
  objects.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  objects.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');

  for (let i = 0; i < pages.length; i++) {
    const contentObjNum = nextObjStart + i * 2 + 1;
    const stream = pages[i].join('\n');
    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentObjNum} 0 R >>`,
    );
    objects.push(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
  }

  const chunks: string[] = ['%PDF-1.4\n'];
  const offsets: number[] = [0];
  let bytePos = chunks[0].length;

  for (let i = 0; i < objects.length; i++) {
    offsets.push(bytePos);
    const body = `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
    chunks.push(body);
    bytePos += body.length;
  }

  const xrefPos = bytePos;
  chunks.push(`xref\n0 ${objects.length + 1}\n`);
  chunks.push('0000000000 65535 f \n');
  for (let i = 1; i < offsets.length; i++) {
    chunks.push(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }
  chunks.push(
    `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`,
  );

  const fullStr = chunks.join('');
  const bytes = new Uint8Array(fullStr.length);
  for (let i = 0; i < fullStr.length; i++) {
    bytes[i] = fullStr.charCodeAt(i) & 0xff;
  }
  return bytes;
}

export function downloadGoogleNapPdfGuide(params: PdfExportParams): string {
  const bytes = generateGoogleNapPdfBytes(params);
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const blob = new Blob([copy.buffer], { type: 'application/pdf' });
  const filename =
    params.lang === 'en'
      ? 'google-nap-signal-chain-dsp-guide-en.pdf'
      : 'google-nap-guia-cadena-senal-dsp-es.pdf';

  if (typeof document !== 'undefined' && typeof URL !== 'undefined') {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  }
  return filename;
}

export const exportTechnicalAudioPdf = downloadGoogleNapPdfGuide;
