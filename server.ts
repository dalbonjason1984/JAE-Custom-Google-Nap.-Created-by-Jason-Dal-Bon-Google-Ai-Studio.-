import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const ALLOWED_ROOMS = new Set(['bedroom', 'living_room', 'office', 'transit']);
const ALLOWED_OPENINGS = new Set(['unsealed_window', 'thin_door', 'blackout_sealed', 'open_plan']);
const ALLOWED_LIGHTS = new Set(['bright_sunlight', 'dim', 'dark']);
const ALLOWED_THERMAL = new Set(['drafty_cold', 'warm_humid', 'temperate']);
const ALLOWED_CHRONO = new Set(['early', 'balanced', 'night']);
const ALLOWED_NOISE_SOURCES = new Set([
  'traffic',
  'voices',
  'construction',
  'appliances',
  'quiet',
]);

interface SmartNapRequestBody {
  roomType?: unknown;
  noiseSources?: unknown;
  openings?: unknown;
  lighting?: unknown;
  thermal?: unknown;
  durationMin?: unknown;
  chronotype?: unknown;
  lang?: unknown;
  ambientDbEstimate?: unknown;
  customNotes?: unknown;
}

function sanitizeRoomPayload(raw: SmartNapRequestBody) {
  const roomType =
    typeof raw.roomType === 'string' && ALLOWED_ROOMS.has(raw.roomType) ? raw.roomType : 'bedroom';
  const openings =
    typeof raw.openings === 'string' && ALLOWED_OPENINGS.has(raw.openings)
      ? raw.openings
      : 'unsealed_window';
  const lighting =
    typeof raw.lighting === 'string' && ALLOWED_LIGHTS.has(raw.lighting) ? raw.lighting : 'dim';
  const thermal =
    typeof raw.thermal === 'string' && ALLOWED_THERMAL.has(raw.thermal) ? raw.thermal : 'temperate';
  const chronotype =
    typeof raw.chronotype === 'string' && ALLOWED_CHRONO.has(raw.chronotype)
      ? raw.chronotype
      : 'balanced';
  const lang = raw.lang === 'en' ? 'en' : 'es';

  const noiseSources = Array.isArray(raw.noiseSources)
    ? raw.noiseSources
        .filter((item): item is string => typeof item === 'string' && ALLOWED_NOISE_SOURCES.has(item))
        .slice(0, 5)
    : ['traffic'];

  const durationMin =
    typeof raw.durationMin === 'number' && Number.isFinite(raw.durationMin)
      ? Math.min(240, Math.max(5, Math.round(raw.durationMin)))
      : 20;

  const ambientDbEstimate =
    typeof raw.ambientDbEstimate === 'number' &&
    Number.isFinite(raw.ambientDbEstimate) &&
    raw.ambientDbEstimate >= 15 &&
    raw.ambientDbEstimate <= 120
      ? Math.round(raw.ambientDbEstimate)
      : null;

  const customNotes =
    typeof raw.customNotes === 'string' ? raw.customNotes.trim().slice(0, 280) : '';

  return {
    roomType,
    noiseSources: noiseSources.length > 0 ? noiseSources : ['quiet'],
    openings,
    lighting,
    thermal,
    durationMin,
    chronotype,
    lang,
    ambientDbEstimate,
    customNotes,
  };
}

interface AuditDeviceInput {
  name?: unknown;
  brand?: unknown;
  model?: unknown;
  roomZone?: unknown;
  protocol?: unknown;
  encryptedStream?: unknown;
  firmwareUpdated?: unknown;
  batteryPercent?: unknown;
  signalDbm?: unknown;
  latencyMs?: unknown;
  status?: unknown;
  capabilities?: unknown;
}

interface AuditEventInput {
  kind?: unknown;
  deviceName?: unknown;
  note?: unknown;
  severity?: unknown;
}

interface NapSessionAuditRequestBody {
  sleptMinutes?: unknown;
  plannedMinutes?: unknown;
  latencyMinutes?: unknown;
  mitigatedSpikes?: unknown;
  noiseShield?: unknown;
  ambient?: unknown;
  music?: unknown;
  wakeSound?: unknown;
  qualityStars?: unknown;
  location?: unknown;
  note?: unknown;
  lang?: unknown;
  devices?: unknown;
  events?: unknown;
}

function sanitizeSessionAuditPayload(raw: NapSessionAuditRequestBody) {
  const lang = raw.lang === 'en' ? 'en' : 'es';
  const sleptMinutes =
    typeof raw.sleptMinutes === 'number' && Number.isFinite(raw.sleptMinutes)
      ? Math.min(240, Math.max(1, Math.round(raw.sleptMinutes)))
      : 20;
  const plannedMinutes =
    typeof raw.plannedMinutes === 'number' && Number.isFinite(raw.plannedMinutes)
      ? Math.min(240, Math.max(1, Math.round(raw.plannedMinutes)))
      : sleptMinutes;
  const latencyMinutes =
    typeof raw.latencyMinutes === 'number' && Number.isFinite(raw.latencyMinutes)
      ? Math.min(30, Math.max(0, Math.round(raw.latencyMinutes)))
      : 0;
  const mitigatedSpikes =
    typeof raw.mitigatedSpikes === 'number' && Number.isFinite(raw.mitigatedSpikes)
      ? Math.min(500, Math.max(0, Math.round(raw.mitigatedSpikes)))
      : 0;
  const qualityStars =
    typeof raw.qualityStars === 'number' && Number.isFinite(raw.qualityStars)
      ? Math.min(5, Math.max(0, Math.round(raw.qualityStars)))
      : 0;

  const noiseShield =
    raw.noiseShield === 'off' || raw.noiseShield === 'heavy' ? raw.noiseShield : 'balanced';
  const ambient = typeof raw.ambient === 'string' ? raw.ambient.slice(0, 32) : 'rain';
  const music = typeof raw.music === 'string' ? raw.music.slice(0, 24) : 'lull';
  const wakeSound = typeof raw.wakeSound === 'string' ? raw.wakeSound.slice(0, 24) : 'soft';
  const location = typeof raw.location === 'string' ? raw.location.trim().slice(0, 80) : '';
  const note = typeof raw.note === 'string' ? raw.note.trim().slice(0, 160) : '';

  const devices = Array.isArray(raw.devices)
    ? (raw.devices as AuditDeviceInput[])
        .filter((d) => Boolean(d) && typeof d === 'object')
        .slice(0, 12)
        .map((d) => ({
          name: typeof d.name === 'string' ? d.name.trim().slice(0, 60) : 'Monitor',
          brand: typeof d.brand === 'string' ? d.brand.trim().slice(0, 40) : 'generic',
          model: typeof d.model === 'string' ? d.model.trim().slice(0, 60) : 'monitor',
          roomZone: typeof d.roomZone === 'string' ? d.roomZone.trim().slice(0, 40) : 'Dormitorio',
          protocol: typeof d.protocol === 'string' ? d.protocol.trim().slice(0, 30) : 'webrtc_cloud',
          encryptedStream: Boolean(d.encryptedStream),
          firmwareUpdated: Boolean(d.firmwareUpdated),
          batteryPercent:
            typeof d.batteryPercent === 'number' && Number.isFinite(d.batteryPercent)
              ? Math.min(100, Math.max(0, Math.round(d.batteryPercent)))
              : null,
          signalDbm:
            typeof d.signalDbm === 'number' && Number.isFinite(d.signalDbm)
              ? Math.min(-25, Math.max(-98, Math.round(d.signalDbm)))
              : -55,
          latencyMs:
            typeof d.latencyMs === 'number' && Number.isFinite(d.latencyMs)
              ? Math.min(5000, Math.max(5, Math.round(d.latencyMs)))
              : 90,
          status:
            d.status === 'standby' || d.status === 'attention' ? d.status : 'synced',
          capabilities: Array.isArray(d.capabilities)
            ? d.capabilities.filter((c): c is string => typeof c === 'string').slice(0, 6)
            : ['audio'],
        }))
    : [];

  const events = Array.isArray(raw.events)
    ? (raw.events as AuditEventInput[])
        .filter((ev) => Boolean(ev) && typeof ev === 'object')
        .slice(0, 20)
        .map((ev) => ({
          kind: typeof ev.kind === 'string' ? ev.kind.slice(0, 32) : 'sync_ok',
          deviceName: typeof ev.deviceName === 'string' ? ev.deviceName.slice(0, 60) : '',
          note: typeof ev.note === 'string' ? ev.note.trim().slice(0, 140) : '',
          severity:
            ev.severity === 'warning' || ev.severity === 'critical' ? ev.severity : 'info',
        }))
    : [];

  return {
    lang,
    sleptMinutes,
    plannedMinutes,
    latencyMinutes,
    mitigatedSpikes,
    qualityStars,
    noiseShield,
    ambient,
    music,
    wakeSound,
    location,
    note,
    devices,
    events,
  };
}

function getApiKey(): string | null {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key || key === 'MY_GEMINI_API_KEY') return null;
  return key;
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '48kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/smart-nap/analyze', async (req: Request, res: Response) => {
    const apiKey = getApiKey();
    if (!apiKey) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured yet. Please add your key in Settings > Secrets to enable Smart Nap AI analysis.',
      });
      return;
    }

    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      res.status(400).json({ error: 'Invalid request body.' });
      return;
    }

    const input = sanitizeRoomPayload(req.body as SmartNapRequestBody);

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const targetLanguage = input.lang === 'en' ? 'English' : 'Spanish';

    const prompt = [
      `Analyze this sleeper's room conformation and environmental vulnerabilities for a ${input.durationMin}-minute nap:`,
      `- Room type: ${input.roomType}`,
      `- Openings/boundaries: ${input.openings}`,
      `- Lighting: ${input.lighting}`,
      `- Thermal/airflow: ${input.thermal}`,
      `- Potential disturbing noises: ${input.noiseSources.join(', ')}`,
      `- Sleeper chronotype: ${input.chronotype}`,
      input.ambientDbEstimate !== null
        ? `- Measured ambient noise reading: ~${input.ambientDbEstimate} dBA`
        : '- Measured ambient noise reading: not sampled',
      input.customNotes ? `- User room notes: "${input.customNotes}"` : '',
      ``,
      `Respond strictly in ${targetLanguage}.`,
      `Select the best ambient sound strictly from: none, rain, ocean, pink, brown, white, binaural, alpha10, delta174.`,
      `Select music strictly from: none, lull.`,
      `Select wake sound strictly from: soft, bells, harp, prog528, alarm.`,
      `Select noiseShield strictly from: off, balanced, heavy.`,
      `Provide 3 concise, high-value room vulnerability findings (acoustic bleed, light/thermal, interruption vectors) and actionable mitigations.`,
    ]
      .filter(Boolean)
      .join('\n');

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'You are the Smart Nap AI Companion created by JAE Custom for Google Nap. Your specialty is architectural sleep acoustics, room vulnerability mitigation, and protective sound masking so heavy external noises or sudden disturbances never intrude on a nap. Be warm, concise, practical, and scientifically grounded.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              vulnerabilityScore: {
                type: Type.INTEGER,
                description: 'Room disturbance vulnerability index from 0 (fortress quiet) to 100 (high intrusion risk).',
              },
              shieldLevel: {
                type: Type.STRING,
                description: 'One of: low, moderate, high (urgency of protection needed).',
              },
              overallVerdict: {
                type: Type.STRING,
                description: 'Concise 1-2 sentence verdict on how vulnerable the room is right now.',
              },
              roomVulnerabilities: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    area: { type: Type.STRING },
                    riskLevel: {
                      type: Type.STRING,
                      description: 'Strictly one of: low, medium, high',
                    },
                    finding: { type: Type.STRING },
                    mitigation: { type: Type.STRING },
                  },
                },
              },
              recommendedProfile: {
                type: Type.OBJECT,
                properties: {
                  ambient: {
                    type: Type.STRING,
                    description: 'One of: none, rain, ocean, pink, brown, white, binaural, alpha10, delta174',
                  },
                  music: {
                    type: Type.STRING,
                    description: 'One of: none, lull',
                  },
                  wake: {
                    type: Type.STRING,
                    description: 'One of: soft, bells, harp, prog528, alarm',
                  },
                  noiseShield: {
                    type: Type.STRING,
                    description: 'One of: off, balanced, heavy',
                  },
                  durationMin: { type: Type.INTEGER },
                  latencyMin: { type: Type.INTEGER },
                  breathingGuide: { type: Type.BOOLEAN },
                  recommendedVolume: { type: Type.INTEGER },
                  maskingStrategy: { type: Type.STRING },
                },
              },
              companionNote: {
                type: Type.STRING,
                description: 'Warm, reassuring 1-2 sentence guidance from the JAE Custom AI companion.',
              },
            },
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'Smart Nap AI returned an empty response.' });
        return;
      }

      const parsed = JSON.parse(rawText) as Record<string, unknown>;
      res.json({
        ...parsed,
        analyzedAt: Date.now(),
        model: 'gemini-4-hydrogen',
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Smart Nap AI analysis failed.';
      const status =
        message.includes('403') || message.includes('PERMISSION_DENIED')
          ? 403
          : message.includes('429') || message.includes('RESOURCE_EXHAUSTED')
            ? 429
            : message.includes('404')
              ? 404
              : 502;
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/nap-session/audit', async (req: Request, res: Response) => {
    const apiKey = getApiKey();
    if (!apiKey) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured yet. Please add your key in Settings > Secrets to enable full AI care & device anomaly auditing.',
      });
      return;
    }

    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      res.status(400).json({ error: 'Invalid request body.' });
      return;
    }

    const input = sanitizeSessionAuditPayload(req.body as NapSessionAuditRequestBody);

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const targetLanguage = input.lang === 'en' ? 'English' : 'Spanish';
    const devicesSummary =
      input.devices.length > 0
        ? input.devices
            .map(
              (d) =>
                `* ${d.name} (${d.brand} · ${d.model} · zone: ${d.roomZone} · protocol: ${d.protocol} · status: ${d.status} · encrypted: ${d.encryptedStream} · firmwareUpdated: ${d.firmwareUpdated} · battery: ${d.batteryPercent ?? 'AC'} · rssi: ${d.signalDbm}dBm · latency: ${d.latencyMs}ms · capabilities: ${d.capabilities.join('/')})`,
            )
            .join('\n')
        : '* No external care monitors linked during this nap session.';

    const eventsSummary =
      input.events.length > 0
        ? input.events
            .map((e) => `* [${e.severity}] ${e.kind}${e.deviceName ? ` (${e.deviceName})` : ''}: ${e.note}`)
            .join('\n')
        : '* No unexpected interruptions or dropout events logged.';

    const prompt = [
      `Perform a complete post-nap care, connectivity, and security anomaly audit for this finished Google Nap session:`,
      `- Actual slept duration: ${input.sleptMinutes} min (planned: ${input.plannedMinutes} min, latency buffer: ${input.latencyMinutes} min)`,
      `- Sleep soundscape: ambient=${input.ambient}, music=${input.music}, wake=${input.wakeSound}, noiseShield=${input.noiseShield}`,
      `- Heavy noise spikes mitigated during nap: ${input.mitigatedSpikes}`,
      `- Sleeper quality rating: ${input.qualityStars > 0 ? `${input.qualityStars}/5` : 'not rated yet'}`,
      input.location ? `- Location tag: ${input.location}` : '',
      input.note ? `- Caregiver / sleeper note: "${input.note}"` : '',
      ``,
      `Synchronized Monitoring & Surveillance Devices:`,
      devicesSummary,
      ``,
      `Session Telemetry Events:`,
      eventsSummary,
      ``,
      `Respond strictly in ${targetLanguage}.`,
      `Detect any anomaly or vulnerability affecting the care of the sleeping person (unencrypted RTSP/streams, weak signal, latency spikes, outdated firmware, critical monitor battery, missing secondary audio/visual backup, or standby monitors).`,
      `Also correlate how the sleep soundscape/shield interacted with the room care setup and give a concise checklist for the next nap.`,
    ]
      .filter(Boolean)
      .join('\n');

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'You are the JAE Custom Care & Monitoring Auditor for Google Nap. Analyze the finished nap session alongside all synchronized baby/sleep/care monitoring and surveillance devices across brands (Nest, Nanit, Owlet, Eufy, Tapo, Arlo, Aqara, Ring, ONVIF/Matter) to surface genuine reliability anomalies, privacy/security vulnerabilities, power risks, and care coverage blind spots.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              careSafetyScore: {
                type: Type.INTEGER,
                description: 'Care continuity & device safety score from 0 to 100.',
              },
              overallStatus: {
                type: Type.STRING,
                description: 'Strictly one of: optimal, attention, critical',
              },
              sessionNarrative: {
                type: Type.STRING,
                description: 'Concise 2-sentence overview of the completed nap and care monitoring.',
              },
              sleepEnvironmentCorrelation: {
                type: Type.STRING,
                description: 'How the acoustic shield and room setup worked with the monitors.',
              },
              deviceAnomalies: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    deviceName: { type: Type.STRING },
                    brand: { type: Type.STRING },
                    severity: {
                      type: Type.STRING,
                      description: 'Strictly one of: low, medium, high',
                    },
                    category: {
                      type: Type.STRING,
                      description: 'Strictly one of: connectivity, security, power, care_coverage',
                    },
                    anomaly: { type: Type.STRING },
                    vulnerability: { type: Type.STRING },
                    remediation: { type: Type.STRING },
                  },
                },
              },
              nextNapChecklist: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'Session audit AI returned an empty response.' });
        return;
      }

      const parsed = JSON.parse(rawText) as Record<string, unknown>;
      res.json({
        ...parsed,
        analyzedAt: Date.now(),
        model: 'gemini-4-hydrogen',
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Nap session audit failed.';
      const status =
        message.includes('403') || message.includes('PERMISSION_DENIED')
          ? 403
          : message.includes('429') || message.includes('RESOURCE_EXHAUSTED')
            ? 429
            : message.includes('404')
              ? 404
              : 502;
      res.status(status).json({ error: message });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Google Nap server listening on http://0.0.0.0:${PORT}`);
  });
}

void createServer();
