import { describe, it, expect, vi, beforeEach } from "vitest";

const repositoryMocks = vi.hoisted(() => ({
  zoneFindById: vi.fn(),
  nodeFindMany: vi.fn(),
}));

vi.mock("../../repositories/index.ts", () => ({
  zone: { findById: repositoryMocks.zoneFindById },
  node: { findMany: repositoryMocks.nodeFindMany },
}));

describe("threshold.service", () => {
  const getThresholdService = async () => {
    return await import("../../services/threshold.service.ts");
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns configured:false when zone is not found", async () => {
    repositoryMocks.zoneFindById.mockResolvedValue(null);

    const { getZoneThresholdStatus } = await getThresholdService();
    const status = await getZoneThresholdStatus(99);

    expect(status).toEqual({
      configured: false,
      targetNRW: null,
      totalNodes: 0,
      nodesWithAlerts: 0,
    });
    expect(repositoryMocks.nodeFindMany).not.toHaveBeenCalled();
  });

  it("returns targetNRW from zone and counts active nodes", async () => {
    repositoryMocks.zoneFindById.mockResolvedValue({ id: 1, targetNRW: 20 });
    repositoryMocks.nodeFindMany.mockResolvedValue([
      { id: 1, status: "ONLINE" },
      { id: 2, status: "ONLINE" },
    ]);

    const { getZoneThresholdStatus } = await getThresholdService();
    const status = await getZoneThresholdStatus(1);

    expect(status).toEqual({
      configured: true,
      targetNRW: 20,
      totalNodes: 2,
      nodesWithAlerts: 0,
    });
    expect(repositoryMocks.nodeFindMany).toHaveBeenCalledWith({
      where: { zoneId: 1, isActive: true },
    });
  });

  it("counts OFFLINE and ERROR nodes as alerts", async () => {
    repositoryMocks.zoneFindById.mockResolvedValue({ id: 2, targetNRW: 25 });
    repositoryMocks.nodeFindMany.mockResolvedValue([
      { id: 1, status: "ONLINE" },
      { id: 2, status: "OFFLINE" },
      { id: 3, status: "ERROR" },
      { id: 4, status: "ONLINE" },
    ]);

    const { getZoneThresholdStatus } = await getThresholdService();
    const status = await getZoneThresholdStatus(2);

    expect(status.totalNodes).toBe(4);
    expect(status.nodesWithAlerts).toBe(2);
  });

  it("converts string zoneId to number in node query", async () => {
    repositoryMocks.zoneFindById.mockResolvedValue({ id: 1, targetNRW: 15 });
    repositoryMocks.nodeFindMany.mockResolvedValue([{ id: 1, status: "ERROR" }]);

    const { getZoneThresholdStatus } = await getThresholdService();
    const status = await getZoneThresholdStatus("1");

    expect(repositoryMocks.nodeFindMany).toHaveBeenCalledWith({
      where: { zoneId: 1, isActive: true },
    });
    expect(status.nodesWithAlerts).toBe(1);
  });
});
