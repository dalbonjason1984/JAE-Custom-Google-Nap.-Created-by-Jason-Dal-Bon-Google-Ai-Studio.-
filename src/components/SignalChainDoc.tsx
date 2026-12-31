import * as d3 from 'd3';
import {
  Activity,
  AudioWaveform,
  FileDown,
  Radio,
  ShieldCheck,
  Sliders,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_SOUND_ENHANCER,
  getAmbientLabel,
  getAtmosphereLabel,
  getMusicLabel,
  type AppLanguage,
  type AppMode,
  type NapSettings,
  type NapTelemetry,
  type SoundEnhancerConfig,
} from '../utils/napLogic';
import {
  SIGNAL_CHAIN_STAGES,
  computePerceptualResponseCurve,
  exportTechnicalAudioPdf,
  type PerceptualCurvePoint,
  type SignalChainStageId,
} from '../utils/pdfGuide';

interface SignalChainDocProps {
  lang: AppLanguage;
  mode: AppMode;
  settings: NapSettings;
  enhancer?: SoundEnhancerConfig;
  telemetry?: NapTelemetry;
  ownerName?: string;
  variant?: 'dashboard' | 'hud';
}

const STAGE_ICONS: Record<SignalChainStageId, typeof Radio> = {
  input: Radio,
  mix: Sliders,
  enhance: Activity,
  output: ShieldCheck,
};

export function SignalChainDoc({
  lang,
  mode,
  settings,
  enhancer = DEFAULT_SOUND_ENHANCER,
  telemetry,
  ownerName = 'Jason Dal Bon',
  variant = 'dashboard',
}: SignalChainDocProps) {
  const en = lang === 'en';
  const hud = variant === 'hud';
  const [selectedStage, setSelectedStage] = useState<SignalChainStageId>('input');
  const [exportStatus, setExportStatus] = useState<string | null>(null);

  const flowSvgRef = useRef<SVGSVGElement | null>(null);
  const curveSvgRef = useRef<SVGSVGElement | null>(null);

  const activeStage =
    SIGNAL_CHAIN_STAGES.find((s) => s.id === selectedStage) ?? SIGNAL_CHAIN_STAGES[0];

  const curveData = useMemo(() => computePerceptualResponseCurve(enhancer), [enhancer]);

  const stageSummary = (id: SignalChainStageId): string => {
    if (id === 'input') {
      const atm =
        settings.atmosphere === 'none'
          ? en
            ? 'No atm'
            : 'Sin atm'
          : `${getAtmosphereLabel(settings.atmosphere, lang)} ${settings.atmosphereVol}%`;
      return `${getAmbientLabel(settings.amb, lang)} · ${atm}`;
    }
    if (id === 'mix') {
      return `100Hz -${enhancer.antiBuzzPercent}% · 2.7k -${enhancer.antiPointyPercent}%`;
    }
    if (id === 'enhance') {
      return `${enhancer.variationDepthPercent}% LFO · ${enhancer.minLoudnessLufs}..${enhancer.maxLoudnessLufs} LUFS`;
    }
    return `${enhancer.peakCeilingDbtp} dBTP · Fade ${settings.fadeSec}s`;
  };

  // D3 Diagram 1: Interactive Nap Audio Signal Flow (Input -> Mix -> Enhancer -> Out)
  useEffect(() => {
    const svgEl = flowSvgRef.current;
    if (!svgEl) return;

    const svg = d3.select(svgEl);
    svg.selectAll('*').remove();

    const width = 720;
    const height = 152;
    const nodeW = 148;
    const nodeH = 98;
    const yTop = 27;

    const palette = hud
      ? {
          link: '#38bdf8',
          linkMuted: '#34324c',
          nodeBg: '#161522',
          nodeSelectedBg: '#0c2635',
          nodeStroke: '#2b2a40',
          accent: '#22d3ee',
          amber: '#fbbf24',
          emerald: '#34d399',
          pink: '#f472b6',
          ink: '#f3f2fa',
          mute: '#9b99b2',
        }
      : {
          link: '#5c6b4e',
          linkMuted: '#c5bfb0',
          nodeBg: '#f6f2e9',
          nodeSelectedBg: '#e7ecdf',
          nodeStroke: '#d5cdbc',
          accent: '#5c6b4e',
          amber: '#a37b35',
          emerald: '#4a6b52',
          pink: '#8a5d62',
          ink: '#2d2b26',
          mute: '#6b675d',
        };

    const stageColors: Record<SignalChainStageId, string> = {
      input: palette.accent,
      mix: palette.amber,
      enhance: palette.emerald,
      output: palette.pink,
    };

    const defs = svg.append('defs');
    const marker = defs
      .append('marker')
      .attr('id', `signal-arrow-${variant}`)
      .attr('viewBox', '0 -4 8 8')
      .attr('refX', 7)
      .attr('refY', 0)
      .attr('markerWidth', 6)
      .attr('markerHeight', 6)
      .attr('orient', 'auto');
    marker.append('path').attr('d', 'M0,-4L8,0L0,4Z').attr('fill', palette.link);

    const nodes = SIGNAL_CHAIN_STAGES.map((stage, i) => ({
      stage,
      x: 16 + i * 178,
      y: yTop,
      cx: 16 + i * 178 + nodeW / 2,
      cy: yTop + nodeH / 2,
    }));

    // Draw directional cubic Bézier D3 links between consecutive nodes
    const linksData = nodes.slice(0, -1).map((src, i) => ({
      source: { x: src.x + nodeW, y: src.cy },
      target: { x: nodes[i + 1].x - 3, y: nodes[i + 1].cy },
      active:
        src.stage.id === selectedStage || nodes[i + 1].stage.id === selectedStage,
    }));

    const linkGen = d3
      .linkHorizontal<{ source: { x: number; y: number }; target: { x: number; y: number } }, { x: number; y: number }>()
      .x((d) => d.x)
      .y((d) => d.y);

    svg
      .append('g')
      .attr('class', 'signal-links')
      .selectAll('path')
      .data(linksData)
      .enter()
      .append('path')
      .attr('d', (d) => linkGen(d) ?? '')
      .attr('fill', 'none')
      .attr('stroke', (d) => (d.active ? palette.link : palette.linkMuted))
      .attr('stroke-width', (d) => (d.active ? 2.4 : 1.7))
      .attr('stroke-dasharray', (d) => (d.active ? 'none' : '4 3'))
      .attr('marker-end', `url(#signal-arrow-${variant})`);

    // Draw interactive D3 stage nodes
    const nodeGroups = svg
      .append('g')
      .attr('class', 'signal-nodes')
      .selectAll('g')
      .data(nodes)
      .enter()
      .append('g')
      .attr('transform', (d) => `translate(${d.x},${d.y})`)
      .style('cursor', 'pointer')
      .on('click', (_ev, d) => {
        setSelectedStage(d.stage.id);
      });

    nodeGroups
      .append('rect')
      .attr('width', nodeW)
      .attr('height', nodeH)
      .attr('rx', 14)
      .attr('fill', (d) =>
        d.stage.id === selectedStage ? palette.nodeSelectedBg : palette.nodeBg,
      )
      .attr('stroke', (d) =>
        d.stage.id === selectedStage ? stageColors[d.stage.id] : palette.nodeStroke,
      )
      .attr('stroke-width', (d) => (d.stage.id === selectedStage ? 2 : 1.2));

    // Top color accent strip
    nodeGroups
      .append('rect')
      .attr('x', 12)
      .attr('y', 10)
      .attr('width', 28)
      .attr('height', 4)
      .attr('rx', 2)
      .attr('fill', (d) => stageColors[d.stage.id]);

    // Step badge
    nodeGroups
      .append('text')
      .attr('x', 12)
      .attr('y', 29)
      .attr('fill', (d) => stageColors[d.stage.id])
      .attr('font-family', 'ui-monospace, SFMono-Regular, Menlo, monospace')
      .attr('font-size', '10px')
      .attr('font-weight', '700')
      .text((d) => `${d.stage.stepNum} · ${d.stage.codeTag.split(' ')[0]}`);

    // Stage name (concise non-truncating title inside node box)
    const shortTitles: Record<SignalChainStageId, { es: string; en: string }> = {
      input: { es: 'Entrada Procedural', en: 'Input Synthesis' },
      mix: { es: 'Mezcla Biquad', en: 'Spectral Mix' },
      enhance: { es: 'LFO y Límites', en: 'LFO Enhancer' },
      output: { es: 'Salida Segura', en: 'Master Protect' },
    };
    nodeGroups
      .append('text')
      .attr('x', 12)
      .attr('y', 50)
      .attr('fill', palette.ink)
      .attr('font-family', 'system-ui, -apple-system, sans-serif')
      .attr('font-size', '12px')
      .attr('font-weight', '600')
      .text((d) => (en ? shortTitles[d.stage.id].en : shortTitles[d.stage.id].es));

    // Live parameter snapshot inside D3 node
    nodeGroups
      .append('text')
      .attr('x', 12)
      .attr('y', 71)
      .attr('fill', palette.mute)
      .attr('font-family', 'ui-monospace, SFMono-Regular, Menlo, monospace')
      .attr('font-size', '9.5px')
      .text((d) => {
        const line = stageSummary(d.stage.id);
        return line.length > 22 ? `${line.slice(0, 21)}…` : line;
      });

    // Sub-node pill count
    nodeGroups
      .append('text')
      .attr('x', 12)
      .attr('y', 87)
      .attr('fill', palette.mute)
      .attr('font-family', 'system-ui, -apple-system, sans-serif')
      .attr('font-size', '9px')
      .text((d) => `${d.stage.nodes[0]} · ${d.stage.nodes[1]}`);

    // Accessible focus/title metadata
    nodeGroups.append('title').text((d) => (en ? d.stage.enTitle : d.stage.esTitle));

    svg
      .attr('viewBox', `0 0 ${width} ${height}`)
      .attr('preserveAspectRatio', 'xMidYMid meet');
  }, [
    en,
    enhancer.antiBuzzPercent,
    enhancer.antiPointyPercent,
    enhancer.maxLoudnessLufs,
    enhancer.minLoudnessLufs,
    enhancer.peakCeilingDbtp,
    enhancer.variationDepthPercent,
    hud,
    lang,
    selectedStage,
    settings.amb,
    settings.atmosphere,
    settings.atmosphereVol,
    settings.fadeSec,
    variant,
  ]);

  // D3 Diagram 2: Live Perceptual Coding Transfer Curve (20Hz - 13kHz)
  useEffect(() => {
    const svgEl = curveSvgRef.current;
    if (!svgEl) return;

    const svg = d3.select(svgEl);
    svg.selectAll('*').remove();

    const width = 720;
    const height = 198;
    const margin = { top: 24, right: 26, bottom: 34, left: 44 };
    const innerW = width - margin.left - margin.right;
    const innerH = height - margin.top - margin.bottom;

    const colors = hud
      ? {
          grid: '#232234',
          zero: '#3f3d5c',
          line: '#22d3ee',
          areaTop: 'rgba(34, 211, 238, 0.28)',
          areaBot: 'rgba(16, 185, 129, 0.02)',
          dot: '#fbbf24',
          text: '#9b99b2',
          label: '#eceaf4',
        }
      : {
          grid: '#dfd8c8',
          zero: '#b4ac9a',
          line: '#5c6b4e',
          areaTop: 'rgba(92, 107, 78, 0.26)',
          areaBot: 'rgba(92, 107, 78, 0.02)',
          dot: '#b58434',
          text: '#6b675d',
          label: '#2d2b26',
        };

    const defs = svg.append('defs');
    const grad = defs
      .append('linearGradient')
      .attr('id', `perceptual-grad-${variant}`)
      .attr('x1', '0%')
      .attr('y1', '0%')
      .attr('x2', '0%')
      .attr('y2', '100%');
    grad.append('stop').attr('offset', '0%').attr('stop-color', colors.areaTop);
    grad.append('stop').attr('offset', '100%').attr('stop-color', colors.areaBot);

    const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

    const xScale = d3.scaleLog().domain([30, 13000]).range([0, innerW]);
    const yScale = d3.scaleLinear().domain([-14, 6]).range([innerH, 0]);

    // Grid lines (-12, -6, 0, +4 dB)
    for (const dbTick of [-12, -6, 0, 4]) {
      const yPos = yScale(dbTick);
      g.append('line')
        .attr('x1', 0)
        .attr('x2', innerW)
        .attr('y1', yPos)
        .attr('y2', yPos)
        .attr('stroke', dbTick === 0 ? colors.zero : colors.grid)
        .attr('stroke-width', dbTick === 0 ? 1.2 : 1)
        .attr('stroke-dasharray', dbTick === 0 ? '4 3' : 'none');

      g.append('text')
        .attr('x', -8)
        .attr('y', yPos + 3)
        .attr('text-anchor', 'end')
        .attr('fill', colors.text)
        .attr('font-family', 'ui-monospace, SFMono-Regular, Menlo, monospace')
        .attr('font-size', '9.5px')
        .text(`${dbTick > 0 ? `+${dbTick}` : dbTick}dB`);
    }

    // Frequency axis labels
    const xTicks = [
      { hz: 50, text: '50Hz' },
      { hz: 100, text: '100Hz' },
      { hz: 225, text: '225Hz' },
      { hz: 500, text: '500Hz' },
      { hz: 1000, text: '1kHz' },
      { hz: 2750, text: '2.75kHz' },
      { hz: 8500, text: '8.5kHz' },
    ];
    for (const t of xTicks) {
      const xPos = xScale(t.hz);
      g.append('line')
        .attr('x1', xPos)
        .attr('x2', xPos)
        .attr('y1', 0)
        .attr('y2', innerH)
        .attr('stroke', colors.grid)
        .attr('stroke-width', 0.8);

      g.append('text')
        .attr('x', xPos)
        .attr('y', innerH + 18)
        .attr('text-anchor', 'middle')
        .attr('fill', colors.text)
        .attr('font-family', 'ui-monospace, SFMono-Regular, Menlo, monospace')
        .attr('font-size', '9.5px')
        .text(t.text);
    }

    const areaGen = d3
      .area<PerceptualCurvePoint>()
      .x((d) => xScale(d.freqHz))
      .y0(yScale(-14))
      .y1((d) => yScale(d.db))
      .curve(d3.curveCatmullRom.alpha(0.5));

    const lineGen = d3
      .line<PerceptualCurvePoint>()
      .x((d) => xScale(d.freqHz))
      .y((d) => yScale(d.db))
      .curve(d3.curveCatmullRom.alpha(0.5));

    g.append('path')
      .datum(curveData)
      .attr('fill', `url(#perceptual-grad-${variant})`)
      .attr('d', areaGen);

    g.append('path')
      .datum(curveData)
      .attr('fill', 'none')
      .attr('stroke', colors.line)
      .attr('stroke-width', 2.4)
      .attr('d', lineGen);

    // Perceptual key-frequency callout dots (100Hz anti-buzz, 225Hz warmth, 2.75kHz de-harsh, LPF)
    const callouts = curveData.filter((d) => Boolean(d.marker));
    const dotGroups = g
      .selectAll('.perceptual-dot')
      .data(callouts)
      .enter()
      .append('g')
      .attr('class', 'perceptual-dot');

    dotGroups
      .append('circle')
      .attr('cx', (d) => xScale(d.freqHz))
      .attr('cy', (d) => yScale(d.db))
      .attr('r', 4)
      .attr('fill', colors.dot)
      .attr('stroke', hud ? '#100f18' : '#ffffff')
      .attr('stroke-width', 1.4);

    dotGroups
      .append('text')
      .attr('x', (d) => xScale(d.freqHz))
      .attr('y', (d) => {
        if (d.marker === '2.75kHz') return yScale(d.db) - 10;
        if (d.marker === 'LPF') return Math.min(innerH - 4, yScale(d.db) + 14);
        return d.db >= 0 ? yScale(d.db) - 10 : yScale(d.db) + 14;
      })
      .attr('text-anchor', 'middle')
      .attr('fill', colors.label)
      .attr('font-family', 'ui-monospace, SFMono-Regular, Menlo, monospace')
      .attr('font-size', '9px')
      .attr('font-weight', '600')
      .text((d) => `${d.marker} (${d.db >= 0 ? `+${d.db}` : d.db}dB)`);

    svg
      .attr('viewBox', `0 0 ${width} ${height}`)
      .attr('preserveAspectRatio', 'xMidYMid meet');
  }, [curveData, hud, variant]);

  const handleExportPdf = () => {
    const filename = exportTechnicalAudioPdf({
      lang,
      mode,
      settings,
      enhancer,
      telemetry,
      ownerName,
    });
    setExportStatus(
      en
        ? `Technical PDF exported: ${filename}`
        : `Guía técnica PDF descargada: ${filename}`,
    );
  };

  const containerClass = hud
    ? 'rounded-2xl border border-[#252436] bg-[#13121c] p-3.5 text-[#eceaf4]'
    : 'rounded-2xl border border-[var(--nap-line)] bg-[var(--nap-card)] p-4 text-[var(--nap-ink)]';

  const mutedClass = hud ? 'text-[#9b99b2]' : 'text-[var(--nap-mute)]';
  const subPanelClass = hud
    ? 'rounded-xl border border-[#252436] bg-[#100f18] p-3'
    : 'rounded-xl border border-[var(--nap-line)] bg-[var(--nap-bg)]/45 p-3';

  return (
    <section
      data-testid="signal-chain-doc"
      aria-label={en ? 'D3 Audio Signal Chain Documentation' : 'Documentación D3 de Cadena de Señal'}
      className={containerClass}
    >
      {/* Header + Downloadable Technical PDF CTA */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <AudioWaveform
              className={`h-4 w-4 shrink-0 ${
                hud ? 'text-cyan-400' : 'text-[#5c6b4e] dark:text-[#9fb08e]'
              }`}
              aria-hidden="true"
            />
            <h3 className="text-sm font-semibold tracking-tight">
              {en
                ? 'SignalChainDoc · D3 Perceptual Audio Pipeline'
                : 'SignalChainDoc · Flujo Perceptual D3 en Vivo'}
            </h3>
          </div>
          <p className={`font-ui mt-1 text-xs leading-relaxed ${mutedClass}`}>
            {en
              ? 'Interactive D3 signal topology and Biquad perceptual slope illustrating how input synthesis, spectral carving, and LFO enhancement protect rest.'
              : 'Topología D3 interactiva y curva Biquad perceptual que muestran cómo entrada, mezcla y mejorador protegen el descanso.'}
          </p>
        </div>

        <button
          type="button"
          data-testid="export-pdf-guide-btn"
          onClick={handleExportPdf}
          className={`font-ui inline-flex min-h-[40px] w-full shrink-0 items-center justify-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold transition active:scale-[0.99] sm:w-auto ${
            hud
              ? 'border border-amber-400/50 bg-amber-400/15 text-amber-200 hover:bg-amber-400/25'
              : 'bg-[#5c6b4e] text-white hover:opacity-95 dark:bg-[#9fb08e] dark:text-[#1d1c19]'
          }`}
        >
          <FileDown className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{en ? 'Export Technical PDF' : 'Exportar Guía PDF'}</span>
        </button>
      </div>

      {exportStatus && (
        <p
          role="status"
          data-testid="pdf-export-status"
          className={`font-ui mt-2.5 rounded-xl border px-3 py-2 text-xs ${
            hud
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
              : 'border-[#5c6b4e]/40 bg-[#5c6b4e]/10 text-[var(--nap-ink)] dark:border-[#9fb08e]/40 dark:bg-[#9fb08e]/10'
          }`}
        >
          {exportStatus}
        </p>
      )}

      {/* D3 Signal Flow Diagram */}
      <div className={`mt-3 ${subPanelClass}`}>
        <div className="flex flex-wrap items-center justify-between gap-2 pb-1.5">
          <span className={`font-mono text-[10px] font-semibold uppercase tracking-wider ${mutedClass}`}>
            {en ? 'D3 SIGNAL FLOW (INPUT → MIX → ENHANCER → OUT)' : 'FLUJO D3 (INPUT → MIX → ENHANCER → OUT)'}
          </span>
          <span className={`font-mono text-[10px] tabular-nums ${mutedClass}`}>
            {getMusicLabel(settings.mus, lang)} · {settings.noiseShield}
          </span>
        </div>

        <svg
          ref={flowSvgRef}
          data-testid="d3-signal-flow-svg"
          role="img"
          aria-label={
            en
              ? 'D3 diagram of nap audio signal chain: Input, Mix, Enhancer, Out'
              : 'Diagrama D3 de cadena de audio: Entrada, Mezcla, Mejorador, Salida'
          }
          className="block h-auto w-full"
        />

        {/* Accessible stage selector buttons synced with D3 graph nodes */}
        <div
          role="group"
          aria-label={en ? 'Inspect signal stage' : 'Inspeccionar etapa de señal'}
          className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-4"
        >
          {SIGNAL_CHAIN_STAGES.map((stage) => {
            const selected = stage.id === activeStage.id;
            const Icon = STAGE_ICONS[stage.id];
            return (
              <button
                key={stage.id}
                type="button"
                aria-pressed={selected}
                data-testid={`signal-stage-${stage.id}`}
                onClick={() => setSelectedStage(stage.id)}
                className={`font-ui flex min-h-[36px] items-center justify-center gap-1.5 rounded-lg border px-2 text-xs font-medium transition ${
                  selected
                    ? hud
                      ? 'border-cyan-400/70 bg-cyan-500/15 text-cyan-200'
                      : 'border-[#5c6b4e] bg-[#5c6b4e] text-white dark:border-[#9fb08e] dark:bg-[#9fb08e] dark:text-[#1d1c19]'
                    : hud
                      ? 'border-[#252436] bg-[#141320] text-[#c7c5da] hover:border-cyan-400/40'
                      : 'border-[var(--nap-line)] bg-transparent text-[var(--nap-ink)] hover:border-[var(--nap-acc)]'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {stage.stepNum} · {stage.codeTag.split(' ')[0]}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Stage Perceptual & DSP Detail Inspector */}
      <div className={`mt-2.5 ${subPanelClass}`}>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <span
              className={`font-mono text-[10px] font-semibold uppercase tracking-wider ${
                hud ? 'text-amber-300' : 'text-[#5c6b4e] dark:text-[#b9c9a8]'
              }`}
            >
              {activeStage.stepNum} · {activeStage.codeTag}
            </span>
            <h4 className="text-sm font-semibold">
              {en ? activeStage.enTitle : activeStage.esTitle}
            </h4>
          </div>
          <span className={`font-ui text-xs ${mutedClass}`}>
            {en ? activeStage.enSubtitle : activeStage.esSubtitle}
          </span>
        </div>

        <div className="mt-2 grid grid-cols-1 gap-2.5 md:grid-cols-2">
          <div>
            <div className={`font-ui text-[10px] font-semibold uppercase tracking-wider ${mutedClass}`}>
              {en ? 'DSP Architecture' : 'Arquitectura DSP'}
            </div>
            <p className="font-ui mt-1 text-xs leading-relaxed">
              {en ? activeStage.enMechanism : activeStage.esMechanism}
            </p>
          </div>
          <div>
            <div className={`font-ui text-[10px] font-semibold uppercase tracking-wider ${mutedClass}`}>
              {en ? 'Perceptual Coding Rationale' : 'Codificación Perceptual'}
            </div>
            <p className="font-ui mt-1 text-xs leading-relaxed">
              {en ? activeStage.enPerceptualWhy : activeStage.esPerceptualWhy}
            </p>
          </div>
        </div>

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-current/10 pt-2 text-[11px]">
          <span className={`font-ui ${mutedClass}`}>
            <strong className={hud ? 'text-[#eceaf4]' : 'text-[var(--nap-ink)]'}>
              {en ? 'Example:' : 'Ejemplo:'}
            </strong>{' '}
            {en ? activeStage.enExample : activeStage.esExample}
          </span>
          <span className={`font-mono tabular-nums ${hud ? 'text-cyan-300/90' : 'text-[#5c6b4e] dark:text-[#b9c9a8]'}`}>
            {activeStage.nodes.join(' · ')}
          </span>
        </div>
      </div>

      {/* D3 Perceptual Coding Spectral Transfer Curve */}
      <div className={`mt-2.5 ${subPanelClass}`}>
        <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
          <span className={`font-mono text-[10px] font-semibold uppercase tracking-wider ${mutedClass}`}>
            {en
              ? 'D3 PERCEPTUAL SPECTRAL SLOPE (30Hz–13kHz · ANTI-HARSH & WARMTH)'
              : 'CURVA ESPECTRAL PERCEPTUAL D3 (30Hz–13kHz · CALIDEZ Y SUAVIZADO)'}
          </span>
          <span className={`font-mono text-[10px] tabular-nums ${mutedClass}`}>
            {enhancer.minLoudnessLufs}..{enhancer.maxLoudnessLufs} LUFS · {enhancer.highCutHz}Hz
          </span>
        </div>

        <svg
          ref={curveSvgRef}
          data-testid="d3-perceptual-curve-svg"
          role="img"
          aria-label={
            en
              ? 'D3 spectral curve showing 100Hz anti-buzz notch, 225Hz warmth shelf, and 2.75kHz de-harsh cut'
              : 'Curva espectral D3 con corte anti-zumbido en 100Hz, calidez en 225Hz y suavizado en 2.75kHz'
          }
          className="block h-auto w-full"
        />
      </div>

      <div className={`font-ui mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-current/10 pt-2 text-[11px] ${mutedClass}`}>
        <span>
          {en
            ? '100% client-side D3 & Web Audio · Zero audio leaves device'
            : 'D3 y Web Audio 100% local · Ningún audio sale del dispositivo'}
        </span>
        <span>
          {ownerName} · JAE Custom · {en ? 'Dedicated to Jancy & Matilda' : 'Dedicado a Jancy & Matilda'}
        </span>
      </div>
    </section>
  );
}
