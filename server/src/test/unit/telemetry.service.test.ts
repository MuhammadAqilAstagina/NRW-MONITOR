import { describe, it, expect, vi, beforeEach } from "vitest";
import type { TelemetryRecord } from "../../telemetry/zona1.mapper.ts";

const mocks = vi.hoisted(() => ({
  findMany: vi.fn(),
  update: vi.fn(),
  cacheDelPattern: vi.fn(),
  upsertMany: vi.fn(),
}));

vi.mock("../../lib/prisma.ts", () => ({
  default: { node: { findMany: mocks.findMany, update: mocks.update } },
}));
vi.mock("../../lib/redis.ts", () => ({ cacheDelPattern: mocks.cacheDelPattern }));
vi.mock("../../repositories/nodeSensor.repository.ts", () => ({ upsertMany: mocks.upsertMany }));

function makeRecord(overrides: Partial<TelemetryRecord> = {}): TelemetryRecord {
  return {
    stationId: 111,
    lps: 120,
    hasFlow: true,
    lastDataAt: new Date(),
    status: "ONLINE",
    sensors: [{ niId: 1055, instrument: "Flow Air Bersih MA. Tangkil", value: 120, unit: "l/s" }],
    ...overrides,
  };
}

function makeNode(overrides: Record<string, unknown> = {}) {
  return {
    id: 33,
    nodeId: "SRC-TANGKIL-70039",
    scadaCode: "111",
    status: "OFFLINE",
    isLocked: false,
    zoneId: 1,
    lps: 0,
    lastDataAt: null,
    ...overrides,
  };
}

describe("telemetry.service applyTelemetry", () => {
  const getApplyTelemetry = async () => (await import("../../telemetry/telemetry.service.ts")).applyTelemetry;
  const emit = vi.fn();
  const io = { to: vi.fn(() => ({ emit })) };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("updates the node matching the station id and upserts its sensors", async () => {
    const record = makeRecord();
    mocks.findMany.mockResolvedValue([makeNode()]);
    mocks.update.mockImplementation(({ data }: { data: Record<string, unknown> }) =>
      Promise.resolve(makeNode(data))
    );

    await (await getApplyTelemetry())([record], io);

    expect(mocks.update).toHaveBeenCalledTimes(1);
    expect(mocks.update.mock.calls[0][0]).toMatchObject({
      where: { id: 33 },
      data: { lps: 120, status: "ONLINE" },
    });
    expect(mocks.upsertMany).toHaveBeenCalledTimes(1);
    expect(mocks.upsertMany.mock.calls[0][0]).toEqual([
      { nodeId: 33, niId: 1055, instrument: "Flow Air Bersih MA. Tangkil", value: 120, unit: "l/s" },
    ]);
  });

  it("resets lps to 0 for stations that have no flow instrument", async () => {
    mocks.findMany.mockResolvedValue([makeNode({ scadaCode: "135", nodeId: "SRC-TANGKIL-135", id: 67, lps: 128.887, status: "ONLINE" })]);
    mocks.update.mockImplementation(({ data }: { data: Record<string, unknown> }) =>
      Promise.resolve(makeNode({ scadaCode: "135", nodeId: "SRC-TANGKIL-135", id: 67, ...data }))
    );

    await (await getApplyTelemetry())([makeRecord({ stationId: 135, lps: null, hasFlow: false, sensors: [] })], io);

    expect(mocks.update.mock.calls[0][0].data.lps).toBe(0);
    expect(mocks.upsertMany.mock.calls[0][0]).toEqual([]);
  });

  it("stores and emits the flow value already rounded to 2 decimals", async () => {
    mocks.findMany.mockResolvedValue([makeNode({ status: "ONLINE" })]);
    mocks.update.mockImplementation(({ data }: { data: Record<string, unknown> }) =>
      Promise.resolve(makeNode({ status: "ONLINE", ...data }))
    );

    await (await getApplyTelemetry())([makeRecord({ lps: 130.57 })], io);

    expect(mocks.update.mock.calls[0][0].data.lps).toBe(130.57);
    const payload = emit.mock.calls.find((call) => call[0] === "telemetry:update")?.[1] as Record<string, unknown>;
    expect(payload.lps).toBe(130.57);
  });

  it("ignores nodes whose scadaCode does not match the station", async () => {
    mocks.findMany.mockResolvedValue([makeNode({ scadaCode: "425" })]);

    await (await getApplyTelemetry())([makeRecord()], io);

    expect(mocks.update).not.toHaveBeenCalled();
    expect(mocks.upsertMany).not.toHaveBeenCalled();
  });

  it("skips locked nodes", async () => {
    mocks.findMany.mockResolvedValue([makeNode({ isLocked: true })]);

    await (await getApplyTelemetry())([makeRecord()], io);

    expect(mocks.update).not.toHaveBeenCalled();
    expect(mocks.upsertMany).not.toHaveBeenCalled();
  });

  it("emits telemetry:update and purges cache only when status changes", async () => {
    mocks.findMany.mockResolvedValue([makeNode({ status: "ONLINE" })]);
    mocks.update.mockImplementation(({ data }: { data: Record<string, unknown> }) =>
      Promise.resolve(makeNode(data))
    );

    await (await getApplyTelemetry())([makeRecord({ status: "ONLINE" })], io);

    expect(emit).toHaveBeenCalledWith(
      "telemetry:update",
      expect.objectContaining({
        nodeId: "SRC-TANGKIL-70039",
        lps: 120,
        sensors: [expect.objectContaining({ niId: 1055, instrument: "Flow Air Bersih MA. Tangkil", unit: "l/s" })],
      })
    );
    expect(emit).not.toHaveBeenCalledWith("status:update", expect.anything());

    mocks.findMany.mockResolvedValue([makeNode({ status: "ONLINE" })]);
    await (await getApplyTelemetry())([makeRecord({ status: "OFFLINE" })], io);

    expect(emit).toHaveBeenCalledWith("status:update", expect.objectContaining({ status: "OFFLINE" }));
    expect(mocks.cacheDelPattern).toHaveBeenCalledWith("nrw:nodes:*");
  });

  it("throttles node cache purge when only sensor values change", async () => {
    mocks.findMany.mockResolvedValue([makeNode({ status: "ONLINE" })]);
    mocks.update.mockImplementation(({ data }: { data: Record<string, unknown> }) =>
      Promise.resolve(makeNode(data))
    );
    const baseline = mocks.cacheDelPattern.mock.calls.length;

    const apply = await getApplyTelemetry();
    await apply([makeRecord({ status: "ONLINE" })], io);
    await apply([makeRecord({ status: "ONLINE" })], io);

    const purges = mocks.cacheDelPattern.mock.calls.length - baseline;
    expect(purges).toBeLessThanOrEqual(1);
  });

  it("omits sensors from the payload when the station reports none", async () => {
    mocks.findMany.mockResolvedValue([makeNode({ status: "ONLINE" })]);
    mocks.update.mockImplementation(({ data }: { data: Record<string, unknown> }) =>
      Promise.resolve(makeNode(data))
    );

    await (await getApplyTelemetry())([makeRecord({ status: "ONLINE", sensors: [] })], io);

    const payload = emit.mock.calls.find((call) => call[0] === "telemetry:update")?.[1] as Record<string, unknown>;
    expect(payload).not.toHaveProperty("sensors");
  });

  it("passes the mapped sensor payload straight to the sensor repository", async () => {
    mocks.findMany.mockResolvedValue([makeNode({ status: "ONLINE" })]);
    mocks.update.mockImplementation(({ data }: { data: Record<string, unknown> }) =>
      Promise.resolve(makeNode(data))
    );

    await (await getApplyTelemetry())(
      [makeRecord({ sensors: [{ niId: 1054, instrument: "SystemLastCorrectlyCommunicationDate", value: 1, unit: null }] })],
      io
    );

    expect(mocks.upsertMany.mock.calls[0][0]).toEqual([
      { nodeId: 33, niId: 1054, instrument: "SystemLastCorrectlyCommunicationDate", value: 1, unit: null },
    ]);
  });
});
