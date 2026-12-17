import type { Zona1Payload, Zona1Sensor, Zona1SensorMetadata } from "./zona1.client.ts";

export type TelemetryRecord = {
  stationId: number;
  lps: number | null;
  /** true when metadata lists a flow instrument (l/s) for this station */
  hasFlow: boolean;
  lastDataAt: Date | null;
  /** ONLINE saat station mengirim data sensor pengukuran; fallback ke lastcomm */
  status: "ONLINE" | "OFFLINE" | "ERROR";
  sensors: Array<{ niId: number; instrument: string; value: number; unit: string | null }>;
};

function parseNumber(value: unknown): number | null {
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

// API Zona 1 mengirim unit kosong untuk beberapa instrumen (pH, energi, dst).
// Fallback unit diturunkan dari nama instrumen; instrumen yang tidak dikenal
// sengaja dibiarkan null agar tidak mengarang satuan.
const UNIT_RULES: Array<{ match: RegExp; unit: string }> = [
  { match: /^ph\b/i, unit: "pH" },
  { match: /flow|debit/i, unit: "l/s" },
  { match: /totalizer/i, unit: "m3" },
  { match: /klor|chlorine/i, unit: "ppm" },
  { match: /temperature|suhu/i, unit: "°C" },
  { match: /battery|baterai/i, unit: "hari" },
  { match: /reliability/i, unit: "%" },
  { match: /reception level/i, unit: "level" },
  { match: /communications triggered per day/i, unit: "/hari" },
  { match: /communication meter/i, unit: "kB" },
];

export function resolveUnit(instrument: string, unit?: string | null): string | null {
  const raw = (unit ?? "").trim();
  if (raw) return raw;
  return UNIT_RULES.find((rule) => rule.match.test(instrument))?.unit ?? null;
}

function normalizedUnit(instrument: string, unit?: string | null): string {
  return (resolveUnit(instrument, unit) ?? "").toLowerCase();
}

function parseSourceDate(sensor: Zona1Sensor): Date | null {
  if (parseNumber(sensor.value) === 0) return null;
  const date = new Date(sensor.timestamp.replace(" ", "T") + "Z");
  return Number.isNaN(date.getTime()) ? null : new Date(date.getTime() - 7 * 60 * 60 * 1000);
}

export function mapZona1(payload: Zona1Payload, metadata: Zona1SensorMetadata[] = []): TelemetryRecord[] {
  return Object.values(payload.data).flatMap((location) => location.station_ids.map((stationId) => {
    const stationSensors = location.sensors.filter((sensor) => metadata.some((item) =>
      Number(item.station_id) === stationId && Number(item.numericInformation_id) === sensor.ni_id
    ));
    const communication = stationSensors.filter((sensor) => sensor.instrument === "SystemLastCorrectlyCommunicationDate");
    const dates = communication.map(parseSourceDate).filter((date): date is Date => date !== null);
    const lastDataAt = dates.sort((a, b) => b.getTime() - a.getTime())[0] ?? null;
    const flow = stationSensors.find((sensor) => normalizedUnit(sensor.instrument, sensor.unit) === "l/s");
    const flowValue = flow ? parseNumber(flow.value) : null;
    // Debit air ditampilkan 2 desimal; pembulatan dilakukan di sini agar
    // nilai tersimpan (DB) dan dipancarkan (socket) sudah konsisten.
    const lps = flowValue === null ? null : Math.round(flowValue * 100) / 100;
    const hasFlow = metadata.some((item) =>
      Number(item.station_id) === stationId && normalizedUnit(item.instrumen ?? "", item.unit) === "l/s"
    );
    const age = lastDataAt ? (Date.now() - lastDataAt.getTime()) / 1000 : Infinity;
    const sensors = stationSensors.filter((sensor) => sensor.instrument !== "SystemLastCorrectlyCommunicationDate").flatMap((sensor) => {
      const value = parseNumber(sensor.value);
      return value === null ? [] : [{ niId: sensor.ni_id, instrument: sensor.instrument, value, unit: resolveUnit(sensor.instrument, sensor.unit) }];
    });
    // Status READY: station dianggap ONLINE begitu API menyertakan data sensor
    // pengukurannya; tanpa sensor pengukuran baru dipakai kedaluwarsa lastcomm.
    const status = sensors.length > 0 ? "ONLINE" : !lastDataAt ? "ERROR" : age <= 180 ? "ONLINE" : "OFFLINE";
    return { stationId, lps, hasFlow, lastDataAt, status, sensors };
  }));
}
