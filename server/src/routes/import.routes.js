const express = require('express');
const multer = require('multer');
const { parse } = require('csv-parse');
const { authenticate, requireRole } = require('../middleware/auth');
const prisma = require('../lib/prisma');
const { emitToZone } = require('../sockets/socketHandler');

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 1024 * 1024 } });

router.post('/nodes', authenticate, requireRole('ADMIN'), upload.single('file'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, error: 'File CSV tidak ditemukan' });
  }

  const csvContent = req.file.buffer.toString('utf-8');
  const records = [];
  const errors = [];

  try {
    const parser = parse(csvContent, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
      relax_column_count: true,
    });

    for await (const record of parser) {
      records.push(record);
    }
  } catch (e) {
    return res.status(400).json({ success: false, error: 'Format CSV tidak valid: ' + e.message });
  }

  if (records.length === 0) {
    return res.status(400).json({ success: false, error: 'CSV kosong atau tidak memiliki data baris' });
  }

  const requiredColumns = ['nodeId', 'name', 'typeId'];
  const csvHeaders = Object.keys(records[0]);
  const missingColumns = requiredColumns.filter((col) => !csvHeaders.includes(col));
  if (missingColumns.length > 0) {
    return res.status(400).json({ success: false, error: `Kolom wajib tidak ditemukan: ${missingColumns.join(', ')}` });
  }

  let created = 0;
  let skipped = 0;

  for (let i = 0; i < records.length; i++) {
    const row = records[i];
    try {
      if (!row.nodeId || !row.name || !row.typeId) {
        errors.push({ row: i + 2, message: 'nodeId, name, typeId wajib diisi' });
        skipped++;
        continue;
      }

      const existing = await prisma.node.findUnique({ where: { nodeId: row.nodeId } });
      if (existing) {
        errors.push({ row: i + 2, message: `nodeId "${row.nodeId}" sudah ada` });
        skipped++;
        continue;
      }

      const nodeType = await prisma.nodeType.findFirst({ where: { id: parseInt(row.typeId) || undefined, code: row.typeCode || undefined } });
      if (!nodeType) {
        errors.push({ row: i + 2, message: `Tipe node "${row.typeId || row.typeCode}" tidak ditemukan` });
        skipped++;
        continue;
      }

      let zone = null;
      if (row.zoneId || row.zoneCode) {
        zone = await prisma.zone.findFirst({ where: { id: parseInt(row.zoneId) || undefined, code: row.zoneCode || undefined } });
      }

      const nodeData = {
        nodeId: row.nodeId,
        name: row.name,
        typeId: nodeType.id,
        zoneId: zone?.id || null,
        sr: row.sr ? parseInt(row.sr) : null,
        flowMeter: row.flowMeter ? parseFloat(row.flowMeter) : null,
        scadaCode: row.scadaCode || null,
        dataMode: ['AUTO', 'HYBRID', 'MANUAL'].includes(row.dataMode) ? row.dataMode : 'AUTO',
      };

      const node = await prisma.node.create({ data: nodeData });

      await prisma.reading.create({
        data: { nodeId: node.id, produksi: 0, distribusi: 0, billed: 0, pemakaian: 0 },
      });

      created++;
    } catch (e) {
      errors.push({ row: i + 2, message: e.message });
      skipped++;
    }
  }

  if (created > 0) {
    try { emitToZone(null, 'node:created', {}); } catch (e) { /* ignore */ }
  }

  res.json({
    success: true,
    data: {
      total: records.length,
      created,
      skipped,
      errors: errors.slice(0, 50),
    },
  });
});

module.exports = router;
