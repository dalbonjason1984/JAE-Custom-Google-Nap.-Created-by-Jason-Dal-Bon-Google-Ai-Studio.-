import {
  Activity,
  AlertTriangle,
  Camera,
  CheckCircle2,
  Lock,
  Plus,
  Radio,
  RefreshCw,
  ShieldAlert,
  Trash2,
  Unlock,
  Wifi,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import {
  MONITOR_BRAND_CATALOG,
  evaluateDeviceTelemetryFindings,
  sanitizeEndpointHint,
  type AppLanguage,
  type MonitorBrandId,
  type MonitorDevice,
  type MonitorProtocol,
  type MonitorStatus,
} from '../utils/napLogic';

interface MonitorSyncPanelProps {
  devices: MonitorDevice[];
  lang: AppLanguage;
  compact?: boolean;
  onAddDevice: (device: MonitorDevice) => void;
  onUpdateDevice: (id: string, partial: Partial<MonitorDevice>) => void;
  onRemoveDevice: (id: string) => void;
}

const SEL_BTN =
  'border-[#5c6b4e] bg-[#5c6b4e] text-white dark:border-[#9fb08e] dark:bg-[#9fb08e] dark:text-[#1d1c19] dark:font-medium';
const UNSEL_BTN =
  'border-[var(--nap-line)] bg-transparent text-[var(--nap-ink)] hover:border-[var(--nap-acc)]';

const PROTOCOL_LABELS: Record<MonitorProtocol, { es: string; en: string }> = {
  webrtc_cloud: { es: 'WebRTC / Cloud TLS', en: 'WebRTC / Cloud TLS' },
  onvif_rtsp: { es: 'ONVIF / RTSP Local', en: 'Local ONVIF / RTSP' },
  matter_thread: { es: 'Matter / Thread', en: 'Matter / Thread' },
  fhss_local: { es: 'FHSS Local Seguro', en: 'Local FHSS Link' },
  ble_health: { es: 'BLE Biométrico', en: 'Biometric BLE' },
  local_usb: { es: 'Sensor / Cámara Local', en: 'Local USB / Cam' },
};

export function MonitorSyncPanel({
  devices,
  lang,
  compact = false,
  onAddDevice,
  onUpdateDevice,
  onRemoveDevice,
}: MonitorSyncPanelProps) {
  const en = lang === 'en';
  const [selectedBrand, setSelectedBrand] = useState<MonitorBrandId>('google_nest');
  const initialPreset = MONITOR_BRAND_CATALOG[0];

  const [alias, setAlias] = useState<string>(initialPreset.label);
  const [model, setModel] = useState<string>(initialPreset.defaultModel);
  const [roomZone, setRoomZone] = useState<string>(en ? 'Nursery / Bedroom' : 'Dormitorio');
  const [protocol, setProtocol] = useState<MonitorProtocol>(initialPreset.defaultProtocol);
  const [endpointHint, setEndpointHint] = useState<string>('');
  const [encryptedStream, setEncryptedStream] = useState<boolean>(initialPreset.defaultEncrypted);
  const [firmwareUpdated, setFirmwareUpdated] = useState<boolean>(true);
  const [batteryPercent, setBatteryPercent] = useState<number | null>(
    initialPreset.hasBattery ? 84 : null,
  );
  const [signalDbm, setSignalDbm] = useState<number>(-52);
  const [scanMessage, setScanMessage] = useState<string | null>(null);
  const [isScanningLocal, setIsScanningLocal] = useState(false);

  const handleSelectBrand = (brandId: MonitorBrandId) => {
    const preset =
      MONITOR_BRAND_CATALOG.find((item) => item.brand === brandId) ?? MONITOR_BRAND_CATALOG[0];
    setSelectedBrand(preset.brand);
    setAlias(preset.label);
    setModel(preset.defaultModel);
    setProtocol(preset.defaultProtocol);
    setEncryptedStream(preset.defaultEncrypted);
    setBatteryPercent(preset.hasBattery ? 84 : null);
    setSignalDbm(preset.defaultProtocol === 'onvif_rtsp' ? -68 : -52);
  };

  const handlePairDevice = (e: FormEvent) => {
    e.preventDefault();
    const preset =
      MONITOR_BRAND_CATALOG.find((item) => item.brand === selectedBrand) ?? MONITOR_BRAND_CATALOG[0];
    const cleanEndpoint = sanitizeEndpointHint(endpointHint);

    const newDevice: MonitorDevice = {
      id: `mon-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      brand: selectedBrand,
      name: alias.trim() || preset.label,
      model: model.trim() || preset.defaultModel,
      roomZone: roomZone.trim() || (en ? 'Bedroom' : 'Dormitorio'),
      protocol,
      endpointHint: cleanEndpoint,
      encryptedStream,
      firmwareUpdated,
      batteryPercent,
      signalDbm,
      latencyMs: protocol === 'local_usb' || protocol === 'fhss_local' ? 35 : 92,
      status: !encryptedStream || signalDbm <= -76 ? 'attention' : 'synced',
      capabilities: preset.capabilities,
      lastHeartbeatAt: Date.now(),
    };

    onAddDevice(newDevice);
    setEndpointHint('');
    setScanMessage(
      en
        ? `Synchronized ${newDevice.name} (${PROTOCOL_LABELS[newDevice.protocol].en}).`
        : `${newDevice.name} sincronizado (${PROTOCOL_LABELS[newDevice.protocol].es}).`,
    );
  };

  const handleScanLocalHardware = async () => {
    if (isScanningLocal) return;
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.enumerateDevices) {
      setScanMessage(
        en
          ? 'Browser hardware enumeration unavailable; pair a monitor using the brand presets below.'
          : 'Escaneo local de medios no disponible en este navegador; sincroniza mediante las marcas debajo.',
      );
      return;
    }

    setIsScanningLocal(true);
    setScanMessage(null);
    try {
      const list = await navigator.mediaDevices.enumerateDevices();
      const mediaMonitors = list.filter(
        (d) => d.kind === 'videoinput' || d.kind === 'audioinput',
      );

      if (mediaMonitors.length === 0) {
        setScanMessage(
          en
            ? 'No local cameras or USB audio sensors detected.'
            : 'No se detectaron cámaras ni sensores de audio locales conectados.',
        );
        return;
      }

      const first = mediaMonitors[0];
      const detectedLabel =
        first.label?.trim() ||
        (first.kind === 'videoinput'
          ? en
            ? 'Local Care Camera'
            : 'Cámara Local de Cuidado'
          : en
            ? 'Local Room Acoustic Sensor'
            : 'Sensor Acústico Local');

      const alreadyAdded = devices.some(
        (d) => d.protocol === 'local_usb' && d.name === detectedLabel,
      );

      if (!alreadyAdded) {
        onAddDevice({
          id: `usb-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          brand: 'onvif_matter',
          name: detectedLabel.slice(0, 60),
          model: first.kind === 'videoinput' ? 'WebRTC Video Feed' : 'Audio Input Monitor',
          roomZone: en ? 'Same Room' : 'Habitación principal',
          protocol: 'local_usb',
          endpointHint: 'local-media-bus',
          encryptedStream: true,
          firmwareUpdated: true,
          batteryPercent: null,
          signalDbm: -38,
          latencyMs: 24,
          status: 'synced',
          capabilities: first.kind === 'videoinput' ? ['video', 'audio'] : ['audio'],
          lastHeartbeatAt: Date.now(),
        });
      }

      setScanMessage(
        en
          ? `Detected ${mediaMonitors.length} local sensor(s) and linked "${detectedLabel}".`
          : `Se detectaron ${mediaMonitors.length} sensor(es) locales y se vinculó «${detectedLabel}».`,
      );
    } catch {
      setScanMessage(
        en
          ? 'Could not query local media devices; configure brand monitors manually.'
          : 'No fue posible consultar dispositivos locales; configura tu marca manualmente.',
      );
    } finally {
      setIsScanningLocal(false);
    }
  };

  const cycleStatus = (dev: MonitorDevice) => {
    const next: MonitorStatus =
      dev.status === 'synced' ? 'standby' : dev.status === 'standby' ? 'attention' : 'synced';
    onUpdateDevice(dev.id, { status: next, lastHeartbeatAt: Date.now() });
  };

  const handlePingHeartbeat = (dev: MonitorDevice) => {
    const nextLatency =
      dev.status === 'attention' ? 520 : dev.protocol === 'local_usb' ? 22 : 78;
    onUpdateDevice(dev.id, {
      lastHeartbeatAt: Date.now(),
      latencyMs: nextLatency,
    });
  };

  const activePreset =
    MONITOR_BRAND_CATALOG.find((b) => b.brand === selectedBrand) ?? MONITOR_BRAND_CATALOG[0];
  const baselineAlerts = evaluateDeviceTelemetryFindings(devices, lang);
  const syncedCount = devices.filter((d) => d.status === 'synced').length;

  return (
    <section
      aria-labelledby="monitors-sync-heading"
      className={
        compact
          ? 'space-y-4'
          : 'rounded-3xl border border-[var(--nap-line)] bg-[var(--nap-card)] p-4 sm:p-5 shadow-sm backdrop-blur-md'
      }
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 id="monitors-sync-heading" className="text-lg font-medium text-[var(--nap-ink)]">
            {en
              ? 'Multi-Brand Care & Surveillance Sync'
              : 'Sincronización de Monitores y Vigilancia'}
          </h2>
          <p className="font-ui mt-0.5 text-xs text-[var(--nap-mute)]">
            {en
              ? 'Pair cameras, crib monitors, and room sensors across brands to audit sleep care continuity.'
              : 'Sincroniza cámaras, monitores de cuna y sensores de distintas marcas para auditar el cuidado durante la siesta.'}
          </p>
        </div>

        <button
          type="button"
          onClick={handleScanLocalHardware}
          disabled={isScanningLocal}
          className="font-ui inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[var(--nap-line)] px-3 text-xs font-medium text-[var(--nap-ink)] transition hover:border-[var(--nap-acc)] disabled:opacity-50"
        >
          <Camera className="h-3.5 w-3.5 text-[#c9a45c]" aria-hidden="true" />
          <span>
            {isScanningLocal
              ? en
                ? 'Scanning…'
                : 'Escaneando…'
              : en
                ? 'Scan Local Sensors'
                : 'Escanear sensores'}
          </span>
        </button>
      </div>

      {scanMessage && (
        <div
          role="status"
          className="font-ui mt-3 flex items-center gap-2 rounded-2xl border border-[var(--nap-line)] bg-[var(--nap-bg)]/50 px-3 py-2 text-xs text-[var(--nap-ink)]"
        >
          <Radio className="h-3.5 w-3.5 shrink-0 text-[#5c6b4e] dark:text-[#b9c9a8]" aria-hidden="true" />
          <span>{scanMessage}</span>
        </div>
      )}

      {/* Brand Catalog Selector */}
      <div className="mt-4">
        <span className="font-ui block text-xs font-medium text-[var(--nap-mute)]">
          {en ? 'Supported Ecosystems & Brands' : 'Marcas y ecosistemas compatibles'}
        </span>
        <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label={en ? 'Monitor Brand' : 'Marca de monitor'}>
          {MONITOR_BRAND_CATALOG.map((item) => {
            const active = selectedBrand === item.brand;
            return (
              <button
                key={item.brand}
                type="button"
                aria-pressed={active}
                onClick={() => handleSelectBrand(item.brand)}
                className={`font-ui min-h-[40px] rounded-xl border px-3 text-xs transition ${
                  active ? SEL_BTN : UNSEL_BTN
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
        <p className="font-ui mt-1.5 text-xs text-[var(--nap-mute)]">
          {en ? activePreset.enDesc : activePreset.esDesc}
        </p>
      </div>

      {/* Add / Pair Form */}
      <form onSubmit={handlePairDevice} className="mt-4 space-y-3 border-t border-[var(--nap-line)] pt-3.5">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <div>
            <label htmlFor="monitor-alias" className="font-ui block text-xs text-[var(--nap-mute)]">
              {en ? 'Device Name' : 'Nombre / Alias'}
            </label>
            <input
              id="monitor-alias"
              type="text"
              maxLength={60}
              value={alias}
              onChange={(e) => setAlias(e.target.value)}
              className="font-ui mt-1 min-h-[42px] w-full rounded-xl border border-[var(--nap-line)] bg-transparent px-3 text-sm text-[var(--nap-ink)] focus:border-[var(--nap-acc)] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="monitor-model" className="font-ui block text-xs text-[var(--nap-mute)]">
              {en ? 'Model' : 'Modelo'}
            </label>
            <input
              id="monitor-model"
              type="text"
              maxLength={60}
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className="font-ui mt-1 min-h-[42px] w-full rounded-xl border border-[var(--nap-line)] bg-transparent px-3 text-sm text-[var(--nap-ink)] focus:border-[var(--nap-acc)] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="monitor-zone" className="font-ui block text-xs text-[var(--nap-mute)]">
              {en ? 'Room / Zone' : 'Sala / Zona'}
            </label>
            <input
              id="monitor-zone"
              type="text"
              maxLength={40}
              value={roomZone}
              onChange={(e) => setRoomZone(e.target.value)}
              className="font-ui mt-1 min-h-[42px] w-full rounded-xl border border-[var(--nap-line)] bg-transparent px-3 text-sm text-[var(--nap-ink)] focus:border-[var(--nap-acc)] focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <div>
            <label htmlFor="monitor-protocol" className="font-ui block text-xs text-[var(--nap-mute)]">
              {en ? 'Sync Protocol' : 'Protocolo de enlace'}
            </label>
            <select
              id="monitor-protocol"
              value={protocol}
              onChange={(e) => setProtocol(e.target.value as MonitorProtocol)}
              className="font-ui mt-1 min-h-[42px] w-full rounded-xl border border-[var(--nap-line)] bg-[var(--nap-bg)] px-3 text-xs text-[var(--nap-ink)] focus:border-[var(--nap-acc)] focus:outline-none"
            >
              {(Object.keys(PROTOCOL_LABELS) as MonitorProtocol[]).map((key) => (
                <option key={key} value={key}>
                  {en ? PROTOCOL_LABELS[key].en : PROTOCOL_LABELS[key].es}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="monitor-endpoint" className="font-ui block text-xs text-[var(--nap-mute)]">
              {en ? 'Bridge / Channel ID (opt.)' : 'Bridge / Canal local (opc.)'}
            </label>
            <input
              id="monitor-endpoint"
              type="text"
              maxLength={140}
              value={endpointHint}
              onChange={(e) => setEndpointHint(e.target.value)}
              placeholder={en ? 'e.g. nursery-cam-1 / matter-node' : 'Ej. cuna-cam-1 / puente-lan'}
              className="font-ui mt-1 min-h-[42px] w-full rounded-xl border border-[var(--nap-line)] bg-transparent px-3 text-xs text-[var(--nap-ink)] placeholder:text-[var(--nap-mute)] focus:border-[var(--nap-acc)] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="monitor-signal" className="font-ui block text-xs text-[var(--nap-mute)]">
              {en ? 'Link Signal (dBm)' : 'Señal RF / Wi-Fi (dBm)'}:{' '}
              <span className="tabular-nums font-medium">{signalDbm} dBm</span>
            </label>
            <input
              id="monitor-signal"
              type="range"
              min={-92}
              max={-32}
              value={signalDbm}
              onChange={(e) => setSignalDbm(Number(e.target.value))}
              className="mt-2 h-8 w-full cursor-pointer accent-[var(--nap-acc2)]"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-pressed={encryptedStream}
            onClick={() => setEncryptedStream((v) => !v)}
            className={`font-ui inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 text-xs transition ${
              encryptedStream ? SEL_BTN : UNSEL_BTN
            }`}
          >
            {encryptedStream ? (
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>
              {encryptedStream
                ? en
                  ? 'Encrypted TLS/SRTP'
                  : 'Cifrado TLS/SRTP'
                : en
                  ? 'Unencrypted Stream'
                  : 'Stream sin cifrado'}
            </span>
          </button>

          <button
            type="button"
            aria-pressed={firmwareUpdated}
            onClick={() => setFirmwareUpdated((v) => !v)}
            className={`font-ui inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 text-xs transition ${
              firmwareUpdated ? SEL_BTN : UNSEL_BTN
            }`}
          >
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {firmwareUpdated
                ? en
                  ? 'Firmware Updated'
                  : 'Firmware al día'
                : en
                  ? 'Firmware Outdated'
                  : 'Firmware pendiente'}
            </span>
          </button>

          {batteryPercent !== null && (
            <label className="font-ui inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[var(--nap-line)] px-3 text-xs text-[var(--nap-ink)]">
              <span>{en ? 'Battery %' : 'Batería %'}</span>
              <input
                type="number"
                min={0}
                max={100}
                value={batteryPercent}
                onChange={(e) =>
                  setBatteryPercent(Math.min(100, Math.max(0, Number(e.target.value) || 0)))
                }
                className="w-14 bg-transparent text-right tabular-nums focus:outline-none"
              />
            </label>
          )}
        </div>

        <button
          type="submit"
          className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl bg-[#5c6b4e] px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:opacity-95 dark:bg-[#9fb08e] dark:text-[#1d1c19]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>{en ? 'Sync Monitoring Device' : 'Sincronizar dispositivo'}</span>
        </button>
      </form>

      {/* Synchronized Devices List */}
      <div className="mt-5 border-t border-[var(--nap-line)] pt-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <span className="font-ui text-xs font-medium text-[var(--nap-ink)]">
            {en ? 'Synchronized Care Devices' : 'Dispositivos sincronizados'} ({devices.length})
          </span>
          <span className="font-ui text-xs tabular-nums text-[var(--nap-mute)]">
            {syncedCount} {en ? 'active' : 'activos'} · {baselineAlerts.length}{' '}
            {en ? 'posture notices' : 'avisos detectados'}
          </span>
        </div>

        {devices.length === 0 ? (
          <p className="font-ui mt-2.5 text-xs text-[var(--nap-mute)]">
            {en
              ? 'No external cameras or care monitors paired yet. Select a brand above or scan local USB/audio sensors.'
              : 'Aún no hay cámaras ni monitores sincronizados. Elige una marca arriba o escanea sensores locales.'}
          </p>
        ) : (
          <ul className="mt-2 divide-y divide-[var(--nap-line)]">
            {devices.map((dev) => {
              const brandLabel =
                MONITOR_BRAND_CATALOG.find((b) => b.brand === dev.brand)?.label ?? dev.brand;
              const statusText =
                dev.status === 'synced'
                  ? en
                    ? 'Synced'
                    : 'Sincronizado'
                  : dev.status === 'standby'
                    ? en
                      ? 'Standby'
                      : 'En espera'
                    : en
                      ? 'Needs Check'
                      : 'Atención';

              return (
                <li key={dev.id} className="py-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[var(--nap-ink)]">
                        {dev.name}{' '}
                        <span className="font-ui text-xs font-normal text-[var(--nap-mute)]">
                          · {brandLabel} · {dev.roomZone}
                        </span>
                      </p>
                      <p className="font-ui mt-0.5 text-xs tabular-nums text-[var(--nap-mute)]">
                        {dev.model} · {en ? PROTOCOL_LABELS[dev.protocol].en : PROTOCOL_LABELS[dev.protocol].es} ·{' '}
                        <Wifi className="inline h-3 w-3" aria-hidden="true" /> {dev.signalDbm} dBm ·{' '}
                        {dev.latencyMs} ms
                        {dev.batteryPercent !== null ? ` · ⚡ ${dev.batteryPercent}%` : ''}
                        {dev.endpointHint ? ` · ${dev.endpointHint}` : ''}
                      </p>
                    </div>

                    <span
                      className={`font-ui inline-flex items-center gap-1 text-xs font-medium ${
                        dev.status === 'synced'
                          ? 'text-[#5c6b4e] dark:text-[#b9c9a8]'
                          : dev.status === 'attention'
                            ? 'text-[#b6564c]'
                            : 'text-[#9e7426] dark:text-[#d8b16a]'
                      }`}
                    >
                      {dev.status === 'attention' ? (
                        <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Activity className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>{statusText}</span>
                    </span>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => cycleStatus(dev)}
                      className="font-ui min-h-[36px] rounded-xl border border-[var(--nap-line)] px-2.5 text-xs text-[var(--nap-ink)] hover:border-[var(--nap-acc)]"
                    >
                      {en ? 'Cycle Status' : 'Cambiar estado'}
                    </button>

                    <button
                      type="button"
                      onClick={() => handlePingHeartbeat(dev)}
                      className="font-ui inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-[var(--nap-line)] px-2.5 text-xs text-[var(--nap-ink)] hover:border-[var(--nap-acc)]"
                    >
                      <RefreshCw className="h-3 w-3" aria-hidden="true" />
                      <span>{en ? 'Check Link' : 'Probar latido'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        onUpdateDevice(dev.id, { encryptedStream: !dev.encryptedStream })
                      }
                      className="font-ui inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-[var(--nap-line)] px-2.5 text-xs text-[var(--nap-ink)] hover:border-[var(--nap-acc)]"
                    >
                      {dev.encryptedStream ? (
                        <Lock className="h-3 w-3 text-[#5c6b4e] dark:text-[#b9c9a8]" aria-hidden="true" />
                      ) : (
                        <ShieldAlert className="h-3 w-3 text-[#b6564c]" aria-hidden="true" />
                      )}
                      <span>
                        {dev.encryptedStream
                          ? en
                            ? 'Encrypted'
                            : 'Cifrado OK'
                          : en
                            ? 'Unencrypted!'
                            : 'Sin cifrado'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        onUpdateDevice(dev.id, { firmwareUpdated: !dev.firmwareUpdated })
                      }
                      className="font-ui min-h-[36px] rounded-xl border border-[var(--nap-line)] px-2.5 text-xs text-[var(--nap-ink)] hover:border-[var(--nap-acc)]"
                    >
                      {dev.firmwareUpdated
                        ? en
                          ? 'FW Current'
                          : 'FW al día'
                        : en
                          ? 'FW Pending'
                          : 'FW antiguo'}
                    </button>

                    <button
                      type="button"
                      onClick={() => onRemoveDevice(dev.id)}
                      aria-label={en ? `Remove ${dev.name}` : `Quitar ${dev.name}`}
                      className="font-ui inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-xl border border-[var(--nap-line)] px-2 text-xs text-[var(--nap-mute)] hover:border-[#b6564c] hover:text-[#b6564c]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
