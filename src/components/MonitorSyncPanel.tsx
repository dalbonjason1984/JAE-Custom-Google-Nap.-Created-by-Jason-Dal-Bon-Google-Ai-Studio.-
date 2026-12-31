import {
  Activity,
  AlertTriangle,
  Camera,
  CheckCircle2,
  GitBranch,
  Lock,
  Plus,
  Radio,
  RefreshCw,
  Shield,
  ShieldAlert,
  Store,
  Trash2,
  Unlock,
  Wifi,
} from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import {
  MONITOR_BRANCH_CATALOG,
  MONITOR_BRAND_CATALOG,
  evaluateDeviceTelemetryFindings,
  inferMonitorBranch,
  sanitizeEndpointHint,
  summarizeMonitorBranches,
  syncBranchDevicesHeartbeat,
  type AppLanguage,
  type MonitorBranchId,
  type MonitorBrandId,
  type MonitorDevice,
  type MonitorProtocol,
  type MonitorStatus,
  type MonitorStoreCategory,
  type MonitorSyncChannel,
  type SurveillanceSyncMode,
} from '../utils/napLogic';

interface MonitorSyncPanelProps {
  devices: MonitorDevice[];
  lang: AppLanguage;
  compact?: boolean;
  onAddDevice: (device: MonitorDevice) => void;
  onUpdateDevice: (id: string, partial: Partial<MonitorDevice>) => void;
  onRemoveDevice: (id: string) => void;
  onReplaceDevices?: (devices: MonitorDevice[]) => void;
}

const SEL_BTN =
  'border-[#5c6b4e] bg-[#5c6b4e] text-white dark:border-[#9fb08e] dark:bg-[#9fb08e] dark:text-[#1d1c19] font-medium';
const UNSEL_BTN =
  'border-[var(--nap-line)] bg-transparent text-[var(--nap-ink)] hover:border-[var(--nap-acc)]';

const PROTOCOL_LABELS: Record<MonitorProtocol, { es: string; en: string }> = {
  webrtc_cloud: { es: 'WebRTC / Cloud TLS', en: 'WebRTC / Cloud TLS' },
  onvif_rtsp: { es: 'ONVIF / RTSP Local', en: 'Local ONVIF / RTSP' },
  matter_thread: { es: 'Matter / Thread', en: 'Matter / Thread' },
  fhss_local: { es: 'FHSS Local Seguro', en: 'Local FHSS Link' },
  ble_health: { es: 'BLE Bienestar (Cuna)', en: 'Crib Wellness BLE' },
  local_usb: { es: 'Sensor / Cámara Local', en: 'Local USB / Cam' },
};

const CHANNEL_LABELS: Record<MonitorSyncChannel, { es: string; en: string }> = {
  local_lan: { es: 'LAN / Wi-Fi local', en: 'Local LAN / Wi-Fi' },
  fhss_direct: { es: 'FHSS directo (sin nube)', en: 'Direct FHSS (no cloud)' },
  mesh_thread: { es: 'Malla Matter / Thread', en: 'Matter / Thread Mesh' },
  cloud_relay: { es: 'Relevo TLS cifrado', en: 'Encrypted TLS Relay' },
};

const SURVEILLANCE_LABELS: Record<SurveillanceSyncMode, { es: string; en: string }> = {
  baby_care: { es: 'Cuidado bebé / llanto', en: 'Baby Care & Cry' },
  perimeter_watch: { es: 'Vigilancia zonal / accesos', en: 'Perimeter Surveillance' },
  dual_sync: { es: 'Sincronía dual (cuidado + área)', en: 'Dual Care + Area Watch' },
};

export function MonitorSyncPanel({
  devices,
  lang,
  compact = false,
  onAddDevice,
  onUpdateDevice,
  onRemoveDevice,
  onReplaceDevices,
}: MonitorSyncPanelProps) {
  const en = lang === 'en';
  const [activeBranchFilter, setActiveBranchFilter] = useState<MonitorBranchId | 'all'>('all');
  const [storeCategoryFilter, setStoreCategoryFilter] = useState<MonitorStoreCategory | 'all'>('all');
  const [selectedBrand, setSelectedBrand] = useState<MonitorBrandId>('google_nest');
  const initialPreset = MONITOR_BRAND_CATALOG[0];

  const [alias, setAlias] = useState<string>(initialPreset.label);
  const [model, setModel] = useState<string>(initialPreset.defaultModel);
  const [branchId, setBranchId] = useState<MonitorBranchId>('nursery');
  const [roomZone, setRoomZone] = useState<string>(en ? 'Nursery / Crib' : 'Cuna / Bebé');
  const [syncChannel, setSyncChannel] = useState<MonitorSyncChannel>(initialPreset.defaultChannel);
  const [surveillanceMode, setSurveillanceMode] = useState<SurveillanceSyncMode>(
    initialPreset.defaultSurveillanceMode,
  );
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

  const visibleBrands = useMemo(() => {
    if (storeCategoryFilter === 'all') return MONITOR_BRAND_CATALOG;
    return MONITOR_BRAND_CATALOG.filter((item) => item.storeCategory === storeCategoryFilter);
  }, [storeCategoryFilter]);

  const branchSummaries = useMemo(() => summarizeMonitorBranches(devices), [devices]);

  const filteredDevices = useMemo(() => {
    if (activeBranchFilter === 'all') return devices;
    return devices.filter(
      (d) => (d.branchId ?? inferMonitorBranch(d.roomZone)) === activeBranchFilter,
    );
  }, [activeBranchFilter, devices]);

  const handleSelectBranchForForm = (nextBranch: MonitorBranchId) => {
    setBranchId(nextBranch);
    const branchSpec =
      MONITOR_BRANCH_CATALOG.find((b) => b.id === nextBranch) ?? MONITOR_BRANCH_CATALOG[0];
    setRoomZone(en ? branchSpec.enLabel : branchSpec.esLabel);
    setSyncChannel(branchSpec.defaultChannel);
    setSurveillanceMode(branchSpec.defaultSurveillanceMode);
  };

  const handleSelectBrand = (brandId: MonitorBrandId) => {
    const preset =
      MONITOR_BRAND_CATALOG.find((item) => item.brand === brandId) ?? MONITOR_BRAND_CATALOG[0];
    setSelectedBrand(preset.brand);
    setAlias(preset.label);
    setModel(preset.defaultModel);
    setProtocol(preset.defaultProtocol);
    setSyncChannel(preset.defaultChannel);
    setSurveillanceMode(preset.defaultSurveillanceMode);
    setEncryptedStream(preset.defaultEncrypted);
    setBatteryPercent(preset.hasBattery ? 84 : null);
    setSignalDbm(preset.defaultProtocol === 'onvif_rtsp' ? -62 : -52);
  };

  const applyBulkDevices = (nextDevices: MonitorDevice[]) => {
    if (onReplaceDevices) {
      onReplaceDevices(nextDevices);
      return;
    }
    for (const dev of nextDevices) {
      onUpdateDevice(dev.id, dev);
    }
  };

  const handleSyncBranches = () => {
    if (devices.length === 0) {
      setScanMessage(
        en
          ? 'Pair at least one monitor or camera in an area below to run local multi-branch sync.'
          : 'Sincroniza al menos un dispositivo en un área debajo para comunicar tus zonas localmente.',
      );
      return;
    }
    const nextDevices = syncBranchDevicesHeartbeat(devices, activeBranchFilter);
    applyBulkDevices(nextDevices);
    const updatedSummaries = summarizeMonitorBranches(nextDevices);
    const targetCount =
      activeBranchFilter === 'all' ? updatedSummaries.length : filteredDevices.length;
    setScanMessage(
      en
        ? activeBranchFilter === 'all'
          ? `Local Multi-Brancher synced across ${targetCount} area(s) (${nextDevices.length} devices).`
          : `Local area link verified for ${targetCount} device(s) in selected branch.`
        : activeBranchFilter === 'all'
          ? `Multi-Brancher sincronizado localmente en ${targetCount} área(s) (${nextDevices.length} dispositivos).`
          : `Enlace local verificado en ${targetCount} dispositivo(s) del área seleccionada.`,
    );
  };

  const handleToggleBranchArm = () => {
    if (filteredDevices.length === 0) return;
    const anySynced = filteredDevices.some((d) => d.status === 'synced');
    const nextStatus: MonitorStatus = anySynced ? 'standby' : 'synced';
    const nextDevices = devices.map((dev) => {
      const devBranch = dev.branchId ?? inferMonitorBranch(dev.roomZone);
      if (activeBranchFilter !== 'all' && devBranch !== activeBranchFilter) return dev;
      return {
        ...dev,
        status: nextStatus,
        lastHeartbeatAt: Date.now(),
      };
    });
    applyBulkDevices(nextDevices);
    setScanMessage(
      en
        ? `${filteredDevices.length} device(s) switched to ${nextStatus === 'synced' ? 'Active Surveillance' : 'Standby'}.`
        : `${filteredDevices.length} dispositivo(s) pasaron a ${nextStatus === 'synced' ? 'Vigilancia Activa' : 'En Espera'}.`,
    );
  };

  const handlePairDevice = (e: FormEvent) => {
    e.preventDefault();
    const preset =
      MONITOR_BRAND_CATALOG.find((item) => item.brand === selectedBrand) ?? MONITOR_BRAND_CATALOG[0];
    const branchSpec =
      MONITOR_BRANCH_CATALOG.find((b) => b.id === branchId) ?? MONITOR_BRANCH_CATALOG[0];
    const cleanEndpoint = sanitizeEndpointHint(endpointHint);

    const newDevice: MonitorDevice = {
      id: `mon-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      brand: selectedBrand,
      name: alias.trim() || preset.label,
      model: model.trim() || preset.defaultModel,
      roomZone: roomZone.trim() || (en ? branchSpec.enLabel : branchSpec.esLabel),
      branchId,
      syncChannel,
      surveillanceMode,
      protocol,
      endpointHint: cleanEndpoint,
      encryptedStream,
      firmwareUpdated,
      batteryPercent,
      signalDbm,
      latencyMs:
        syncChannel === 'fhss_direct' || protocol === 'local_usb'
          ? 24
          : syncChannel === 'local_lan' || syncChannel === 'mesh_thread'
            ? 42
            : 88,
      status: !encryptedStream || signalDbm <= -76 ? 'attention' : 'synced',
      capabilities: preset.capabilities,
      lastHeartbeatAt: Date.now(),
    };

    onAddDevice(newDevice);
    setEndpointHint('');
    setScanMessage(
      en
        ? `Synchronized ${newDevice.name} in ${newDevice.roomZone} (${CHANNEL_LABELS[syncChannel].en}).`
        : `${newDevice.name} sincronizado en ${newDevice.roomZone} (${CHANNEL_LABELS[syncChannel].es}).`,
    );
  };

  const handleScanLocalHardware = async () => {
    if (isScanningLocal) return;
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.enumerateDevices) {
      setScanMessage(
        en
          ? 'Browser hardware enumeration unavailable; pair a store brand monitor using the controls below.'
          : 'Escaneo local de medios no disponible en este navegador; sincroniza las marcas de tienda debajo.',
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
          roomZone: en ? 'Primary Bedroom' : 'Dormitorio',
          branchId: 'bedroom',
          syncChannel: 'local_lan',
          surveillanceMode: 'dual_sync',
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
    const channel = dev.syncChannel ?? 'local_lan';
    const nextLatency =
      dev.status === 'attention'
        ? 520
        : channel === 'fhss_direct' || dev.protocol === 'local_usb'
          ? 22
          : channel === 'local_lan' || channel === 'mesh_thread'
            ? 42
            : 78;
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
      data-testid="monitors-sync-panel"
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
              ? 'Multi-Brancher & Store-Brand Surveillance Sync'
              : 'Multi-Brancher · Monitores y Vigilancia Multi-Área'}
          </h2>
          <p className="font-ui mt-0.5 text-xs text-[var(--nap-mute)]">
            {en
              ? 'Communicate cameras, crib monitors, and room sensors locally across multiple home or store areas.'
              : 'Comunica cámaras, monitores de cuna y sensores locales entre múltiples áreas del hogar o local comercial.'}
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
          data-testid="monitor-sync-status"
          className="font-ui mt-3 flex items-center gap-2 rounded-2xl border border-[var(--nap-line)] bg-[var(--nap-bg)]/50 px-3 py-2 text-xs text-[var(--nap-ink)]"
        >
          <Radio className="h-3.5 w-3.5 shrink-0 text-[#5c6b4e] dark:text-[#b9c9a8]" aria-hidden="true" />
          <span>{scanMessage}</span>
        </div>
      )}

      {/* Multi-Brancher Local Areas & Surveillance Hub */}
      <div
        data-testid="multi-brancher-hub"
        className="mt-4 border-t border-[var(--nap-line)] pt-3.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-ui flex items-center gap-1.5 text-xs font-medium text-[var(--nap-mute)]">
            <GitBranch className="h-3.5 w-3.5 text-[#5c6b4e] dark:text-[#9fb08e]" aria-hidden="true" />
            <span>
              {en
                ? 'Multi-Brancher Areas (Local Communication)'
                : 'Áreas del Multi-Brancher (Comunicación local)'}
            </span>
          </span>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              data-testid="sync-all-branches-btn"
              onClick={handleSyncBranches}
              className="font-ui inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border border-[var(--nap-line)] px-2.5 text-xs font-medium text-[var(--nap-ink)] transition hover:border-[var(--nap-acc)]"
            >
              <RefreshCw className="h-3 w-3 text-[#5c6b4e] dark:text-[#9fb08e]" aria-hidden="true" />
              <span>{en ? 'Sync Local Areas' : 'Sincronizar áreas'}</span>
            </button>

            {filteredDevices.length > 0 && (
              <button
                type="button"
                data-testid="toggle-branch-arm-btn"
                onClick={handleToggleBranchArm}
                className="font-ui inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border border-[var(--nap-line)] px-2.5 text-xs font-medium text-[var(--nap-ink)] transition hover:border-[var(--nap-acc)]"
              >
                <Shield className="h-3 w-3 text-[#c9a45c]" aria-hidden="true" />
                <span>
                  {filteredDevices.some((d) => d.status === 'synced')
                    ? en
                      ? 'Pause Area'
                      : 'Pausar área'
                    : en
                      ? 'Arm Area'
                      : 'Activar área'}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Area Filter Tabs */}
        <div
          className="mt-2 flex flex-wrap gap-1.5"
          role="group"
          aria-label={en ? 'Filter by Branch Area' : 'Filtrar por área'}
        >
          <button
            type="button"
            data-testid="branch-filter-all"
            aria-pressed={activeBranchFilter === 'all'}
            onClick={() => setActiveBranchFilter('all')}
            className={`font-ui min-h-[36px] rounded-xl border px-3 text-xs tabular-nums transition ${
              activeBranchFilter === 'all' ? SEL_BTN : UNSEL_BTN
            }`}
          >
            {en ? `All Areas (${devices.length})` : `Todas (${devices.length})`}
          </button>

          {MONITOR_BRANCH_CATALOG.map((branch) => {
            const summary = branchSummaries.find((s) => s.branchId === branch.id);
            const count = summary?.totalDevices ?? 0;
            const active = activeBranchFilter === branch.id;
            return (
              <button
                key={branch.id}
                type="button"
                data-testid={`branch-filter-${branch.id}`}
                aria-pressed={active}
                onClick={() => setActiveBranchFilter(branch.id)}
                className={`font-ui min-h-[36px] rounded-xl border px-3 text-xs tabular-nums transition ${
                  active ? SEL_BTN : UNSEL_BTN
                }`}
              >
                {en ? branch.enLabel : branch.esLabel}
                {count > 0 ? ` (${count})` : ''}
              </button>
            );
          })}
        </div>

        {/* Active Branches Matrix */}
        {branchSummaries.length > 0 && (
          <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {branchSummaries.map((bSum) => {
              const spec =
                MONITOR_BRANCH_CATALOG.find((b) => b.id === bSum.branchId) ??
                MONITOR_BRANCH_CATALOG[0];
              return (
                <div
                  key={bSum.branchId}
                  data-testid={`branch-summary-${bSum.branchId}`}
                  className="rounded-xl border border-[var(--nap-line)] bg-[var(--nap-bg)]/40 px-3 py-2 text-left"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-ui text-xs font-medium text-[var(--nap-ink)]">
                      {en ? spec.enLabel : spec.esLabel}
                    </span>
                    <span className="font-ui text-[11px] tabular-nums text-[var(--nap-mute)]">
                      {bSum.syncedCount}/{bSum.totalDevices}{' '}
                      {en ? 'synced' : 'activos'} · {bSum.avgLatencyMs} ms
                    </span>
                  </div>
                  <p className="font-ui mt-0.5 text-[11px] tabular-nums text-[var(--nap-mute)]">
                    {bSum.localChannelCount} {en ? 'local link' : 'enlace local'} ·{' '}
                    {bSum.avgSignalDbm} dBm
                    {bSum.unencryptedCount > 0
                      ? en
                        ? ` · ${bSum.unencryptedCount} unencrypted`
                        : ` · ${bSum.unencryptedCount} sin cifrado`
                      : en
                        ? ' · encrypted'
                        : ' · cifrado OK'}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Store-Available Brands Catalog Selector */}
      <div className="mt-4 border-t border-[var(--nap-line)] pt-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-ui flex items-center gap-1.5 text-xs font-medium text-[var(--nap-mute)]">
            <Store className="h-3.5 w-3.5 text-[#c9a45c]" aria-hidden="true" />
            <span>
              {en
                ? 'Retail Store Brands & Local Standards'
                : 'Marcas en tiendas y estándares locales'}
            </span>
          </span>

          <div className="flex flex-wrap gap-1" role="group" aria-label={en ? 'Store Category' : 'Categoría en tienda'}>
            {(
              [
                { id: 'all', es: 'Todas', en: 'All' },
                { id: 'baby_care', es: 'Bebé', en: 'Baby Care' },
                { id: 'home_surveillance', es: 'Vigilancia', en: 'Surveillance' },
                { id: 'open_local', es: 'Local LAN', en: 'Local LAN' },
              ] as const
            ).map((cat) => (
              <button
                key={cat.id}
                type="button"
                data-testid={`store-cat-${cat.id}`}
                aria-pressed={storeCategoryFilter === cat.id}
                onClick={() => setStoreCategoryFilter(cat.id)}
                className={`font-ui min-h-[30px] rounded-lg border px-2.5 text-[11px] transition ${
                  storeCategoryFilter === cat.id ? SEL_BTN : UNSEL_BTN
                }`}
              >
                {en ? cat.en : cat.es}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label={en ? 'Monitor Brand' : 'Marca de monitor'}>
          {visibleBrands.map((item) => {
            const active = selectedBrand === item.brand;
            return (
              <button
                key={item.brand}
                type="button"
                data-testid={`brand-btn-${item.brand}`}
                aria-pressed={active}
                onClick={() => handleSelectBrand(item.brand)}
                className={`font-ui min-h-[38px] rounded-xl border px-3 text-xs transition ${
                  active ? SEL_BTN : UNSEL_BTN
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
        <p className="font-ui mt-1.5 text-xs text-[var(--nap-mute)]">
          {en ? activePreset.storeTagEn : activePreset.storeTagEs} ·{' '}
          {en ? activePreset.enDesc : activePreset.esDesc}
        </p>
      </div>

      {/* Add / Pair Form */}
      <form onSubmit={handlePairDevice} className="mt-4 space-y-3 border-t border-[var(--nap-line)] pt-3.5">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <div>
            <label htmlFor="monitor-alias" className="font-ui block text-xs text-[var(--nap-mute)]">
              {en ? 'Device Name' : 'Nombre / Alias'}
            </label>
            <input
              id="monitor-alias"
              data-testid="monitor-alias-input"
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
            <label htmlFor="monitor-branch-select" className="font-ui block text-xs text-[var(--nap-mute)]">
              {en ? 'Branch Area' : 'Área / Branch'}
            </label>
            <select
              id="monitor-branch-select"
              data-testid="monitor-branch-select"
              value={branchId}
              onChange={(e) => handleSelectBranchForForm(e.target.value as MonitorBranchId)}
              className="font-ui mt-1 min-h-[42px] w-full rounded-xl border border-[var(--nap-line)] bg-[var(--nap-bg)] px-3 text-xs text-[var(--nap-ink)] focus:border-[var(--nap-acc)] focus:outline-none"
            >
              {MONITOR_BRANCH_CATALOG.map((b) => (
                <option key={b.id} value={b.id}>
                  {en ? b.enLabel : b.esLabel}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="monitor-sync-channel" className="font-ui block text-xs text-[var(--nap-mute)]">
              {en ? 'Local Comm Channel' : 'Canal de comunicación'}
            </label>
            <select
              id="monitor-sync-channel"
              data-testid="monitor-channel-select"
              value={syncChannel}
              onChange={(e) => setSyncChannel(e.target.value as MonitorSyncChannel)}
              className="font-ui mt-1 min-h-[42px] w-full rounded-xl border border-[var(--nap-line)] bg-[var(--nap-bg)] px-3 text-xs text-[var(--nap-ink)] focus:border-[var(--nap-acc)] focus:outline-none"
            >
              {(Object.keys(CHANNEL_LABELS) as MonitorSyncChannel[]).map((key) => (
                <option key={key} value={key}>
                  {en ? CHANNEL_LABELS[key].en : CHANNEL_LABELS[key].es}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="monitor-surveillance-mode" className="font-ui block text-xs text-[var(--nap-mute)]">
              {en ? 'Surveillance Sync Mode' : 'Modo vigilancia'}
            </label>
            <select
              id="monitor-surveillance-mode"
              data-testid="monitor-surveillance-select"
              value={surveillanceMode}
              onChange={(e) => setSurveillanceMode(e.target.value as SurveillanceSyncMode)}
              className="font-ui mt-1 min-h-[42px] w-full rounded-xl border border-[var(--nap-line)] bg-[var(--nap-bg)] px-3 text-xs text-[var(--nap-ink)] focus:border-[var(--nap-acc)] focus:outline-none"
            >
              {(Object.keys(SURVEILLANCE_LABELS) as SurveillanceSyncMode[]).map((key) => (
                <option key={key} value={key}>
                  {en ? SURVEILLANCE_LABELS[key].en : SURVEILLANCE_LABELS[key].es}
                </option>
              ))}
            </select>
          </div>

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
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <div>
            <label htmlFor="monitor-zone" className="font-ui block text-xs text-[var(--nap-mute)]">
              {en ? 'Area Label / Sub-zone' : 'Sub-zona / Etiqueta'}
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

          <div>
            <label htmlFor="monitor-endpoint" className="font-ui block text-xs text-[var(--nap-mute)]">
              {en ? 'Bridge / Local IP (opt.)' : 'Bridge / IP Local (opc.)'}
            </label>
            <input
              id="monitor-endpoint"
              type="text"
              maxLength={140}
              value={endpointHint}
              onChange={(e) => setEndpointHint(e.target.value)}
              placeholder={en ? 'e.g. 192.168.1.45 / cuna-1' : 'Ej. 192.168.1.45 / pasillo-1'}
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
          data-testid="pair-monitor-submit-btn"
          className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl bg-[#5c6b4e] px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:opacity-95 dark:bg-[#9fb08e] dark:text-[#1d1c19]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>{en ? 'Sync Monitoring Device to Area' : 'Sincronizar dispositivo al área'}</span>
        </button>
      </form>

      {/* Synchronized Devices List */}
      <div className="mt-5 border-t border-[var(--nap-line)] pt-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <span className="font-ui text-xs font-medium text-[var(--nap-ink)]">
            {en ? 'Synchronized Area Devices' : 'Dispositivos sincronizados'} ({filteredDevices.length}
            {activeBranchFilter !== 'all' ? ` / ${devices.length}` : ''})
          </span>
          <span className="font-ui text-xs tabular-nums text-[var(--nap-mute)]">
            {syncedCount} {en ? 'active' : 'activos'} · {baselineAlerts.length}{' '}
            {en ? 'posture notices' : 'avisos detectados'}
          </span>
        </div>

        {filteredDevices.length === 0 ? (
          <p className="font-ui mt-2.5 text-xs text-[var(--nap-mute)]">
            {devices.length === 0
              ? en
                ? 'No cameras or care monitors paired yet. Pick a store brand & branch area above or scan local sensors.'
                : 'Aún no hay cámaras ni monitores sincronizados. Elige una marca de tienda y área arriba o escanea sensores locales.'
              : en
                ? 'No devices assigned to this area yet. Select another area or pair a device above.'
                : 'No hay dispositivos asignados a esta área todavía. Elige otra área o sincroniza uno arriba.'}
          </p>
        ) : (
          <ul className="mt-2 divide-y divide-[var(--nap-line)]">
            {filteredDevices.map((dev) => {
              const brandLabel =
                MONITOR_BRAND_CATALOG.find((b) => b.brand === dev.brand)?.label ?? dev.brand;
              const branchSpec = MONITOR_BRANCH_CATALOG.find(
                (b) => b.id === (dev.branchId ?? inferMonitorBranch(dev.roomZone)),
              );
              const channelText = dev.syncChannel
                ? en
                  ? CHANNEL_LABELS[dev.syncChannel].en
                  : CHANNEL_LABELS[dev.syncChannel].es
                : en
                  ? PROTOCOL_LABELS[dev.protocol].en
                  : PROTOCOL_LABELS[dev.protocol].es;
              const modeText = dev.surveillanceMode
                ? en
                  ? SURVEILLANCE_LABELS[dev.surveillanceMode].en
                  : SURVEILLANCE_LABELS[dev.surveillanceMode].es
                : null;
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
                <li key={dev.id} data-testid={`monitor-row-${dev.id}`} className="py-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[var(--nap-ink)]">
                        {dev.name}{' '}
                        <span className="font-ui text-xs font-normal text-[var(--nap-mute)]">
                          · {brandLabel} ·{' '}
                          {branchSpec ? (en ? branchSpec.enLabel : branchSpec.esLabel) : dev.roomZone}
                        </span>
                      </p>
                      <p className="font-ui mt-0.5 text-xs tabular-nums text-[var(--nap-mute)]">
                        {dev.model} · {channelText}
                        {modeText ? ` · ${modeText}` : ''} ·{' '}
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
