import { fetchZona1, fetchZona1SensorMetadata } from "./zona1.client.ts";
import { mapZona1 } from "./zona1.mapper.ts";
import { applyTelemetry } from "./telemetry.service.ts";

export function startTelemetryPoller(io: Parameters<typeof applyTelemetry>[1], url: string, intervalMs: number, timeoutMs: number): () => void {
  let running = false;
  let metadata: Awaited<ReturnType<typeof fetchZona1SensorMetadata>> = [];
  let metadataAt = 0;
  const poll = async () => {
    if (running) return;
    running = true;
    try {
      if (metadata.length === 0 || Date.now() - metadataAt >= 10 * 60 * 1000) {
        try {
          metadata = await fetchZona1SensorMetadata(url, timeoutMs);
          metadataAt = Date.now();
        } catch (error) {
          console.error("[Telemetry] sensor metadata failed:", error instanceof Error ? error.message : String(error));
        }
      }
      if (metadata.length === 0) {
        console.warn("[Telemetry] skipping poll: sensor metadata unavailable");
        return;
      }
      await applyTelemetry(mapZona1(await fetchZona1(url, timeoutMs), metadata), io);
    }
    catch (error) { console.error("[Telemetry] poll failed:", error instanceof Error ? error.message : String(error)); }
    finally { running = false; }
  };
  void poll();
  const timer = setInterval(poll, intervalMs);
  return () => clearInterval(timer);
}
