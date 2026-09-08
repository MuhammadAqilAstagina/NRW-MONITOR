const XLSX = require('xlsx');
const { node: nodeRepository } = require('../repositories');

async function exportReadingsToCsv(zoneId) {
  const where = { deletedAt: null, isActive: true };
  if (zoneId) where.zoneId = Number(zoneId);

  const nodes = await nodeRepository.findMany({
    where,
    include: {
      reading: { select: { produksi: true, distribusi: true, billed: true, pemakaian: true, nrw: true, debitAir: true } },
      type: { select: { name: true } },
      zone: { select: { name: true } },
    },
  });

  const rows = nodes.map((n) => ({
    'Node ID': n.nodeId,
    'Nama': n.name,
    'Tipe': n.type?.name || '',
    'Zona': n.zone?.name || '',
    'Produksi (L/s)': n.reading?.produksi || 0,
    'Distribusi (L/s)': n.reading?.distribusi || 0,
    'Billed (L/s)': n.reading?.billed || 0,
    'Pemakaian (L/s)': n.reading?.pemakaian || 0,
    'NRW (L/s)': n.reading?.nrw || 0,
    'Debit Air': n.reading?.debitAir || '',
  }));

  const ws = XLSX.utils.json_to_sheet(rows);
  const csv = XLSX.utils.sheet_to_csv(ws);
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

  const rows = history.map((h) => ({
    'Zona': h.zone?.name || 'Global',
    'Period Start': h.periodStart?.toISOString().slice(0, 10) || '',
    'Period End': h.periodEnd?.toISOString().slice(0, 10) || '',
    'Total Produksi': h.totalProduksi,
    'Total Distribusi': h.totalDistribusi,
    'Total Billed': h.totalBilled,
    'Total Pemakaian': h.totalPemakaian,
    'Total NRW': h.totalNRW,
    'NRW %': h.totalNRWPercent?.toFixed(2),
    'Physical Loss': h.physicalLoss,
    'Commercial Loss': h.commercialLoss,
    'Method': h.calculationMethod,
    'Computed At': h.computedAt?.toISOString() || '',
    'Computed By': h.computedBy || '',
  }));

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(rows);
  XLSX.utils.book_append_sheet(wb, ws, 'NRW History');
  return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
}

module.exports = { exportReadingsToCsv, exportNrwHistoryToExcel };
