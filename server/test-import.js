const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const path = require('path');
const { parse } = require('csv-parse/sync');

const prisma = new PrismaClient();

const NODE_TYPE_MAP = {
  'SRC':  'SRC',
  'PS':   'PS',
  'RES':  'RES',
  'DIST': 'IRS',
  'DMA':  'DMA',
  'DMZ':  'DMZ',
};

function detectTypeFromPrefix(nodeId) {
  const prefix = nodeId.split('-')[0];
  return NODE_TYPE_MAP[prefix] || 'DMA';
}

function isSimulationFormat(records) {
  if (!records || records.length === 0) return false;
  const headers = Object.keys(records[0]);
  return headers.includes('baseFlow') || headers.includes('variance') || headers.includes('profile');
}

async function main() {
  const csvPath = path.join(__dirname, 'data/simulation-nodes.csv');
  const csvContent = fs.readFileSync(csvPath, 'utf-8');
  const records = parse(csvContent, { columns: true, skip_empty_lines: true, trim: true });

  console.log(`CSV loaded: ${records.length} rows`);
  console.log(`Headers: ${Object.keys(records[0]).join(', ')}`);
  console.log(`Is simulation format: ${isSimulationFormat(records)}`);

  const simulation = isSimulationFormat(records);
  let created = 0;
  let skipped = 0;
  const errors = [];

  for (let i = 0; i < records.length; i++) {
    const row = records[i];
    try {
      if (!row.nodeId) {
        errors.push({ row: i + 2, message: 'nodeId wajib diisi' });
        skipped++;
        continue;
      }

      const existing = await prisma.node.findUnique({ where: { nodeId: row.nodeId } });
      if (existing) {
        errors.push({ row: i + 2, message: `nodeId "${row.nodeId}" sudah ada` });
        skipped++;
        continue;
      }

      const name = row.name || row.nodeId;
      let typeCode = row.typeCode;
      if (!typeCode && simulation) {
        typeCode = detectTypeFromPrefix(row.nodeId);
      }
      if (!typeCode) {
        errors.push({ row: i + 2, message: 'typeId atau typeCode wajib diisi' });
        skipped++;
        continue;
      }

      const nodeType = await prisma.nodeType.findFirst({ where: { code: typeCode } });
      if (!nodeType) {
        errors.push({ row: i + 2, message: `Tipe node "${typeCode}" tidak ditemukan` });
        skipped++;
        continue;
      }

      let zone = null;
      if (row.zoneCode) {
        zone = await prisma.zone.findFirst({ where: { code: row.zoneCode, deletedAt: null } });
      }

      const node = await prisma.node.create({
        data: {
          nodeId: row.nodeId,
          name,
          typeId: nodeType.id,
          zoneId: zone?.id || null,
        },
      });

      const deviceId = `SENSOR-${node.nodeId}-${Date.now()}`;
      await prisma.sensorDevice.create({
        data: {
          deviceId,
          nodeId: node.id,
          sensorType: 'FLOW_PRESSURE',
          protocol: 'MQTT',
          isActive: true,
        },
      });

      console.log(`  Created: ${row.nodeId} (type: ${typeCode}, zone: ${zone?.code || 'none'})`);
      created++;
    } catch (e) {
      errors.push({ row: i + 2, message: e.message });
      skipped++;
    }
  }

  console.log(`\nResult: ${created} created, ${skipped} skipped`);
  if (errors.length > 0) {
    console.log('Errors:', errors.slice(0, 5));
  }

  const nodeCount = await prisma.node.count({ where: { deletedAt: null } });
  const sensorCount = await prisma.sensorDevice.count();
  console.log(`\nDatabase: ${nodeCount} nodes, ${sensorCount} sensor devices`);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
