const ExcelJS = require('exceljs');
const { node: nodeRepository } = require('../repositories');

async function exportReadingsToCsv(zoneId) {
  const where = { deletedAt: null, isActive: true };
  if (zoneId) where.zoneId = Number(zoneId);

  const BATCH_SIZE = 500;
  let cursor = undefined;
  const allNodes = [];

  while (true) {
    const batch = await nodeRepository.findMany({
      where,
      include: {
        reading: { select: { produksi: true, distribusi: true, billed: true, pemakaian: true, nrw: true, debitAir: true } },
        type: { select: { name: true } },
        zone: { select: { name: true } },
      },
      take: BATCH_SIZE,
      skip: cursor ? 1 : 0,
      cursor: cursor ? { id: cursor } : undefined,
      orderBy: { id: 'asc' },
    });
    if (batch.length === 0) break;
    allNodes.push(...batch);
    cursor = batch[batch.length - 1].id;
    if (batch.length < BATCH_SIZE) break;
  }

  const headers = ['Node ID', 'Nama', 'Tipe', 'Zona', 'Produksi (L/s)', 'Distribusi (L/s)', 'Billed (L/s)', 'Pemakaian (L/s)', 'NRW (L/s)', 'Debit Air'];
  const rows = allNodes.map((n) => [
    n.nodeId,
    n.name,
    n.type?.name || '',
    n.zone?.name || '',
    n.reading?.produksi || 0,
    n.reading?.distribusi || 0,
    n.reading?.billed || 0,
    n.reading?.pemakaian || 0,
    n.reading?.nrw || 0,
    n.reading?.debitAir || '',
  ]);

  const csvRows = [headers, ...rows];
  const csv = csvRows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n');
  return csv;
}

async function exportNrwHistoryToExcel(zoneId) {
  const { nrwCalculation: nrwRepo } = require('../repositories');
  const where = {};
  if (zoneId) where.zoneId = Number(zoneId);

  const history = await nrwRepo.model.findMany({
    where,
    orderBy: { periodStart: 'desc' },
    take: 100,
    include: { zone: { select: { name: true } } },
  });

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('NRW History');

  sheet.columns = [
    { header: 'Zona', key: 'zone', width: 20 },
    { header: 'Period Start', key: 'periodStart', width: 15 },
    { header: 'Period End', key: 'periodEnd', width: 15 },
    { header: 'Total Produksi', key: 'totalProduksi', width: 18 },
    { header: 'Total Distribusi', key: 'totalDistribusi', width: 18 },
    { header: 'Total Billed', key: 'totalBilled', width: 15 },
    { header: 'Total Pemakaian', key: 'totalPemakaian', width: 18 },
    { header: 'Total NRW', key: 'totalNRW', width: 15 },
    { header: 'NRW %', key: 'nrwPercent', width: 10 },
    { header: 'Physical Loss', key: 'physicalLoss', width: 15 },
    { header: 'Commercial Loss', key: 'commercialLoss', width: 18 },
    { header: 'Method', key: 'method', width: 15 },
    { header: 'Computed At', key: 'computedAt', width: 20 },
    { header: 'Computed By', key: 'computedBy', width: 15 },
  ];

  history.forEach((h) => {
    sheet.addRow({
      zone: h.zone?.name || 'Global',
      periodStart: h.periodStart?.toISOString().slice(0, 10) || '',
      periodEnd: h.periodEnd?.toISOString().slice(0, 10) || '',
      totalProduksi: h.totalProduksi,
      totalDistribusi: h.totalDistribusi,
      totalBilled: h.totalBilled,
      totalPemakaian: h.totalPemakaian,
      totalNRW: h.totalNRW,
      nrwPercent: h.totalNRWPercent?.toFixed(2),
      physicalLoss: h.physicalLoss,
      commercialLoss: h.commercialLoss,
      method: h.calculationMethod,
      computedAt: h.computedAt?.toISOString() || '',
      computedBy: h.computedBy || '',
    });
  });

  const buffer = await workbook.xlsx.writeBuffer();
  return buffer;
}

async function exportNodesToCsv(zoneId) {
  const { node: nodeRepo, zone: zoneRepo } = require('../repositories');
  const where = { deletedAt: null, isActive: true };
  if (zoneId) where.zoneId = Number(zoneId);

  const nodes = await nodeRepo.findMany({
    where,
    include: {
      type: { select: { name: true } },
      meterType: { select: { name: true } },
      zone: { select: { name: true } },
      reading: { select: { produksi: true, distribusi: true, pemakaian: true, nrw: true } },
    },
    orderBy: { id: 'asc' },
  });

  const headers = ['Node ID', 'Nama', 'Tipe', 'Meter Type', 'Zona', 'SR', 'Flow Meter', 'SCADA Code', 'Data Mode', 'Produksi', 'Distribusi', 'Pemakaian', 'NRW', 'Status'];
  const rows = nodes.map((n) => [
    n.nodeId,
    n.name,
    n.type?.name || '',
    n.meterType?.name || '',
    n.zone?.name || '',
    n.sr || '',
    n.flowMeter || '',
    n.scadaCode || '',
    n.dataMode || '',
    n.reading?.produksi || '',
    n.reading?.distribusi || '',
    n.reading?.pemakaian || '',
    n.reading?.nrw || '',
    n.is_locked ? 'Locked' : 'Active',
  ]);

  const csvRows = [headers, ...rows];
  return csvRows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n');
}

async function exportZonesToCsv() {
  const { zone: zoneRepo } = require('../repositories');
  const zones = await zoneRepo.findAllWithConfig({}, { include: { dmaConfig: true, _count: { select: { nodes: true } } } });

  const headers = ['Kode', 'Nama', 'Deskripsi', 'Total Nodes', 'Target NRW %', 'Min Pressure', 'Max Pressure', 'Alert Flow Min', 'Alert Flow Max', 'Alert Pressure Min', 'Alert Pressure Max'];
  const rows = zones.map((z) => [
    z.code,
    z.name,
    z.description || '',
    z._count?.nodes || 0,
    z.dmaConfig?.targetNRW || '',
    z.dmaConfig?.minPressure || '',
    z.dmaConfig?.maxPressure || '',
    z.dmaConfig?.alertFlowMin || '',
    z.dmaConfig?.alertFlowMax || '',
    z.dmaConfig?.alertPressureMin || '',
    z.dmaConfig?.alertPressureMax || '',
  ]);

  const csvRows = [headers, ...rows];
  return csvRows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n');
}

module.exports = { exportReadingsToCsv, exportNrwHistoryToExcel, exportNodesToCsv, exportZonesToCsv };
