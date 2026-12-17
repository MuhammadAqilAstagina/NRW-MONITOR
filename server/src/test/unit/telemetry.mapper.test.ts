import { describe, it, expect } from "vitest";
import { mapZona1 } from "../../telemetry/zona1.mapper.ts";
import type { Zona1Payload, Zona1SensorMetadata } from "../../telemetry/zona1.client.ts";

function wib(offsetMs: number): string {
  const date = new Date(Date.now() + 7 * 60 * 60 * 1000 + offsetMs);
  return date.toISOString().replace("T", " ").slice(0, 23);
}

const metadata: Zona1SensorMetadata[] = [
  { station_id: "111", numericInformation_id: "1055", instrumen: "Flow Air Bersih MA. Tangkil", unit: "l/s" },
  { station_id: "111", numericInformation_id: "1056" },
  { station_id: "111", numericInformation_id: "1057" },
  { station_id: "111", numericInformation_id: "1054" },
  { station_id: "135", numericInformation_id: "1096" },
  { station_id: "311", numericInformation_id: "1321" },
  { station_id: "129", numericInformation_id: "1090" },
  { station_id: "319", numericInformation_id: "1329" },
  { station_id: "425", numericInformation_id: "1956" },
  { station_id: "425", numericInformation_id: "1958" },
  { station_id: "425", numericInformation_id: "1959" },
  { station_id: "425", numericInformation_id: "1954" },
  { station_id: "425", numericInformation_id: "1960" },
  { station_id: "425", numericInformation_id: "1957" },
  { station_id: "425", numericInformation_id: "1955" },
  { station_id: "425", numericInformation_id: "1953" },
  { station_id: "425", numericInformation_id: "1961" },
];

const payload: Zona1Payload = {
  zona: "1",
  updated_at: wib(0),
  data: {
    tangkil: {
      lokasi: "MATA AIR TANGKIL",
      station_ids: [111, 135],
      sensors: [
        { instrument: "Flow Air Bersih MA. Tangkil", ni_id: 1055, value: "130.567", unit: "l/s", timestamp: wib(-1000) },
        { instrument: "Ph Air Bersih MA. Tangkil", ni_id: 1056, value: "7.2", unit: "", timestamp: wib(-1000) },
        { instrument: "Totalizer Air Bersih MA. Tangkil", ni_id: 1054, value: "1234.5", unit: "m3", timestamp: wib(-1000) },
        { instrument: "SystemLastCorrectlyCommunicationDate", ni_id: 1057, value: "1", unit: "", timestamp: wib(-500) },
        { instrument: "SystemLastCorrectlyCommunicationDate", ni_id: 1096, value: "1", unit: "", timestamp: wib(-600) },
      ],
    },
    int_cikreteg: {
      lokasi: "INTAKE CIKRETEG",
      station_ids: [311, 129],
      sensors: [
        { instrument: "SystemLastCorrectlyCommunicationDate", ni_id: 1321, value: "45575.539903425924", unit: "", timestamp: "2024-10-10 12:57:27.6564376" },
        { instrument: "SystemLastCorrectlyCommunicationDate", ni_id: 1090, value: "1", unit: "", timestamp: wib(-300) },
      ],
    },
    reservoir_cikreteg: {
      lokasi: "RESERVOIR CIKRETEG",
      station_ids: [319, 425],
      sensors: [
        { instrument: "SystemLastCorrectlyCommunicationDate", ni_id: 1329, value: "0", unit: "", timestamp: "0001-01-01 00:00:00.0000000" },
        { instrument: "Sisa Klor Reservoir Cikreteg", ni_id: 1953, value: "0.0966", unit: "ppm", timestamp: "2025-12-13 16:00:00.0000000" },
        { instrument: "Internal temperature", ni_id: 1958, value: "36", unit: "degC", timestamp: "2025-12-13 16:00:00.0000000" },
        { instrument: "Remaining battery life", ni_id: 1957, value: "0", unit: "d", timestamp: "2025-12-13 16:00:00.0000000" },
        { instrument: "Reception level", ni_id: 1954, value: "20", unit: "[0-32]", timestamp: "2025-12-13 16:00:00.0000000" },
        { instrument: "Reliability of communications", ni_id: 1960, value: "100", unit: "%", timestamp: "2025-12-13 16:00:00.0000000" },
        { instrument: "Energy consumed", ni_id: 1956, value: "35244", unit: "", timestamp: "2025-12-13 16:00:00.0000000" },
        { instrument: "Number of communications triggered per day", ni_id: 1959, value: "12", unit: "", timestamp: "2025-12-13 16:00:00.0000000" },
        { instrument: "SCADA CS communication meter", ni_id: 1955, value: "4522.35", unit: "kB", timestamp: "2025-12-13 16:00:00.0000000" },
        { instrument: "SystemLastCorrectlyCommunicationDate", ni_id: 1961, value: "1", unit: "", timestamp: "2025-12-13 16:00:00.0000000" },
      ],
    },
  },
};

function byStation(records: ReturnType<typeof mapZona1>, stationId: number) {
  const record = records.find((item) => item.stationId === stationId);
  if (!record) throw new Error(`missing record for station ${stationId}`);
  return record;
}

describe("zona1.mapper", () => {
  it("creates one record per station (6 stations from 3 locations)", () => {
    const records = mapZona1(payload, metadata);
    expect(records).toHaveLength(6);
    expect(records.map((record) => record.stationId).sort((a, b) => a - b)).toEqual([111, 129, 135, 311, 319, 425]);
  });

  it("maps flow to lps and separates 111 sensors from 135", () => {
    const records = mapZona1(payload, metadata);
    const tangkilRtu = byStation(records, 111);
    const tangkilSensor = byStation(records, 135);

    expect(tangkilRtu.lps).toBe(130.57);
    expect(tangkilRtu.hasFlow).toBe(true);
    expect(tangkilRtu.sensors.map((sensor) => sensor.instrument)).toEqual([
      "Flow Air Bersih MA. Tangkil",
      "Ph Air Bersih MA. Tangkil",
      "Totalizer Air Bersih MA. Tangkil",
    ]);
    expect(tangkilSensor.lps).toBeNull();
    expect(tangkilSensor.hasFlow).toBe(false);
    expect(tangkilSensor.sensors).toHaveLength(0);
    expect(byStation(records, 425).hasFlow).toBe(false);
  });

  it("marks a station ONLINE as soon as it reports measurement sensors", () => {
    const records = mapZona1(payload, metadata);
    // 425 punya 8 sensor pengukuran meski lastcomm-nya sudah setahun lalu
    expect(byStation(records, 425).status).toBe("ONLINE");
    expect(byStation(records, 425).lastDataAt).not.toBeNull();
    // tanpa sensor pengukuran, status jatuh ke aturan lastcomm
    expect(byStation(records, 111).status).toBe("ONLINE");
    expect(byStation(records, 135).status).toBe("ONLINE");
    expect(byStation(records, 129).status).toBe("ONLINE");
    expect(byStation(records, 311).status).toBe("OFFLINE");
    expect(byStation(records, 319).status).toBe("ERROR");
  });

  it("rounds the flow reading to 2 decimals", () => {
    const records = mapZona1(payload, metadata);
    expect(byStation(records, 111).lps).toBe(130.57);
    expect(byStation(records, 425).lps).toBeNull();
  });

  it("keeps non-communication sensors for 425 but drops the last-comm sensor", () => {
    const records = mapZona1(payload, metadata);
    const reservoir = byStation(records, 425);
    expect(reservoir.sensors).toHaveLength(8);
    expect(reservoir.sensors.some((sensor) => sensor.instrument === "SystemLastCorrectlyCommunicationDate")).toBe(false);
    expect(reservoir.lps).toBeNull();
  });

  it("converts WIB timestamps to UTC (minus 7 hours)", () => {
    const records = mapZona1(payload, metadata);
    const record = byStation(records, 111);
    expect(record.lastDataAt).not.toBeNull();
    const skew = Date.now() - record.lastDataAt!.getTime();
    expect(skew).toBeGreaterThan(0);
    expect(skew).toBeLessThan(180_000);
  });

  it("infers missing units from the instrument name and keeps known units", () => {
    const records = mapZona1(payload, metadata);
    const unitOf = (record: ReturnType<typeof mapZona1>[number], niId: number) =>
      record.sensors.find((sensor) => sensor.niId === niId)?.unit ?? null;

    // API mengirim unit kosong -> fallback dari nama instrumen
    expect(unitOf(byStation(records, 111), 1056)).toBe("pH");
    expect(unitOf(byStation(records, 425), 1959)).toBe("/hari");
    // unit dari API tetap dipertahankan
    expect(unitOf(byStation(records, 111), 1055)).toBe("l/s");
    expect(unitOf(byStation(records, 111), 1054)).toBe("m3");
    expect(unitOf(byStation(records, 425), 1953)).toBe("ppm");
    expect(unitOf(byStation(records, 425), 1958)).toBe("degC");
    // instrumen yang tidak dikenal tidak boleh dikarang satuan
    expect(unitOf(byStation(records, 425), 1956)).toBeNull();
  });

  it("drops sensors without metadata attribution", () => {
    const records = mapZona1(payload, [{ station_id: "111", numericInformation_id: "1055" }]);
    const tangkilRtu = byStation(records, 111);
    expect(tangkilRtu.sensors).toHaveLength(1);
    expect(byStation(records, 425).sensors).toHaveLength(0);
  });
});
