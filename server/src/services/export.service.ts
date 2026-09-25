import ExcelJS from "exceljs";
import type { NrwCalculation, Zone } from "@prisma/client";
import {
  node as nodeRepository,
  nrwCalculation as nrwRepo,
  zone as zoneRepo,
} from "../repositories/index.ts";

interface ReadingExportNode {
  id: number;
  nodeId: string;
  name: string;
  type: { name: string } | null;
  zone: { name: string } | null;
  reading: {
    produksi: number | null;
    distribusi: number | null;
    billed: number | null;
    pemakaian: number | null;
    nrw: number | null;
    debitAir: string | null;
  } | null;
}

interface NodeExportNode {
  nodeId: string;
  name: string;
  sr: number | null;
  maxFlowMeter: number | null;
  scadaCode: string | null;
  type: { name: string } | null;
  meterType: { name: string } | null;
  zone: { name: string } | null;
  reading: {
    produksi: number | null;
    distribusi: number | null;
    pemakaian: number | null;
    nrw: number | null;
  } | null;
}

type NrwHistoryRow = NrwCalculation & { zone: { name: string } | null };
type ZoneExportRow = Zone & { _count: { nodes: number } };

async function exportReadingsToCsv(zoneId?: unknown) {
  const where: Record<string, unknown> = { deletedAt: null, isActive: true };
  if (zoneId) where.zoneId = Number(zoneId);

  const BATCH_SIZE = 500;
  let cursor: number | undefined = undefined;
  const allNodes: ReadingExportNode[] = [];

  while (true) {
    const batch: ReadingExportNode[] = await nodeRepository.findMany<ReadingExportNode>({
      where,
      include: {
        reading: {
          select: {
            produksi: true,
            distribusi: true,
            billed: true,
            pemakaian: true,
            nrw: true,
            debitAir: true,
          },
        },
        type: { select: { name: true } },
        zone: { select: { name: true } },
      },
      take: BATCH_SIZE,
      skip: cursor ? 1 : 0,
      cursor: cursor ? { id: cursor } : undefined,
      orderBy: { id: "asc" },
    });
    if (batch.length === 0) break;
    allNodes.push(...batch);
    cursor = batch[batch.length - 1].id;
    if (batch.length < BATCH_SIZE) break;
  }

  const headers = [
    "Node ID",
    "Nama",
    "Tipe",
    "Zona",
    "Produksi (L/s)",
    "Distribusi (L/s)",
    "Billed (L/s)",
    "Pemakaian (L/s)",
    "NRW (L/s)",
    "Debit Air",
  ];
  const rows = allNodes.map((n) => [
    n.nodeId,
    n.name,
    n.type?.name || "",
    n.zone?.name || "",
    n.reading?.produksi || 0,
    n.reading?.distribusi || 0,
    n.reading?.billed || 0,
    n.reading?.pemakaian || 0,
    n.reading?.nrw || 0,
    n.reading?.debitAir || "",
  ]);

  const csvRows = [headers, ...rows];
  const csv = csvRows
    .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
    .join("\n");
  return csv;
}

async function exportNrwHistoryToExcel(zoneId?: unknown) {
  const where: Record<string, unknown> = {};
  if (zoneId) where.zoneId = Number(zoneId);

  const history = await nrwRepo.findManyRaw<NrwHistoryRow>({
    where,
    orderBy: { periodStart: "desc" },
    take: 100,
    include: { zone: { select: { name: true } } },
  });

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("NRW History");

  sheet.columns = [
    { header: "Zona", key: "zone", width: 20 },
    { header: "Period Start", key: "periodStart", width: 15 },
    { header: "Period End", key: "periodEnd", width: 15 },
    { header: "Total Produksi", key: "totalProduksi", width: 18 },
    { header: "Total Distribusi", key: "totalDistribusi", width: 18 },
    { header: "Total Billed", key: "totalBilled", width: 15 },
    { header: "Total Pemakaian", key: "totalPemakaian", width: 18 },
    { header: "Total NRW", key: "totalNRW", width: 15 },
    { header: "NRW %", key: "nrwPercent", width: 10 },
    { header: "Physical Loss", key: "physicalLoss", width: 15 },
    { header: "Commercial Loss", key: "commercialLoss", width: 18 },
    { header: "Method", key: "method", width: 15 },
    { header: "Computed At", key: "computedAt", width: 20 },
    { header: "Computed By", key: "computedBy", width: 15 },
  ];

  history.forEach((h) => {
    sheet.addRow({
      zone: h.zone?.name || "Global",
      periodStart: h.periodStart?.toISOString().slice(0, 10) || "",
      periodEnd: h.periodEnd?.toISOString().slice(0, 10) || "",
      totalProduksi: h.totalProduksi,
      totalDistribusi: h.totalDistribusi,
      totalBilled: h.totalBilled,
      totalPemakaian: h.totalPemakaian,
      totalNRW: h.totalNRW,
      nrwPercent: h.totalNRWPercent?.toFixed(2),
      physicalLoss: h.physicalLoss,
      commercialLoss: h.commercialLoss,
      method: h.calculationMethod,
      computedAt: h.computedAt?.toISOString() || "",
      computedBy: h.computedBy || "",
    });
  });

  const buffer = await workbook.xlsx.writeBuffer();
  return buffer;
}

async function exportNodesToCsv(zoneId?: unknown) {
  const where: Record<string, unknown> = { deletedAt: null, isActive: true };
  if (zoneId) where.zoneId = Number(zoneId);

  const nodes = await nodeRepository.findMany<NodeExportNode>({
    where,
    include: {
      type: { select: { name: true } },
      meterType: { select: { name: true } },
      zone: { select: { name: true } },
      reading: { select: { produksi: true, distribusi: true, pemakaian: true, nrw: true } },
    },
    orderBy: { id: "asc" },
  });

  const headers = [
    "Node ID",
    "Nama",
    "Tipe",
    "Meter Type",
    "Zona",
    "SR",
    "Flow Meter",
    "SCADA Code",
    "Produksi",
    "Distribusi",
    "Pemakaian",
    "NRW",
  ];
  const rows = nodes.map((n) => [
    n.nodeId,
    n.name,
    n.type?.name || "",
    n.meterType?.name || "",
    n.zone?.name || "",
    n.sr || "",
    n.maxFlowMeter || "",
    n.scadaCode || "",
    n.reading?.produksi || "",
    n.reading?.distribusi || "",
    n.reading?.pemakaian || "",
    n.reading?.nrw || "",
  ]);

  const csvRows = [headers, ...rows];
  return csvRows
    .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
    .join("\n");
}

async function exportZonesToCsv() {
  const zones = await zoneRepo.findAllWithConfig<ZoneExportRow>();

  const headers = ["Kode", "Nama", "Deskripsi", "Total Nodes", "Target NRW %"];
  const rows = zones.map((z) => [
    z.code,
    z.name,
    z.description || "",
    z._count?.nodes || 0,
    z.targetNRW || "",
  ]);

  const csvRows = [headers, ...rows];
  return csvRows
    .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
    .join("\n");
}

export { exportReadingsToCsv, exportNrwHistoryToExcel, exportNodesToCsv, exportZonesToCsv };
