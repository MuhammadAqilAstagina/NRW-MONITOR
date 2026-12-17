export type Zona1Sensor = {
  instrument: string;
  ni_id: number;
  value: string;
  unit: string;
  timestamp: string;
};

export type Zona1Payload = {
  zona: string;
  updated_at: string;
  data: Record<string, { lokasi: string; station_ids: number[]; sensors: Zona1Sensor[] }>;
};
export type Zona1SensorMetadata = { station_id: string; numericInformation_id: string; instrumen?: string; unit?: string };

export async function fetchZona1(url: string, timeoutMs: number): Promise<Zona1Payload> {
  const response = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
  if (!response.ok) throw new Error(`Zona 1 API returned HTTP ${response.status}`);
  return (await response.json()) as Zona1Payload;
}

export async function fetchZona1SensorMetadata(url: string, timeoutMs: number): Promise<Zona1SensorMetadata[]> {
  const response = await fetch(`${url}/sensors`, { signal: AbortSignal.timeout(timeoutMs) });
  if (!response.ok) throw new Error(`Zona 1 sensor API returned HTTP ${response.status}`);
  const payload = (await response.json()) as { sensors?: Zona1SensorMetadata[] };
  return payload.sensors ?? [];
}
