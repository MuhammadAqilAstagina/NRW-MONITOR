import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

const ZONES = [
  { code: "Z1", name: "Zona 1 - Rancamaya", desc: "Zona produksi utama, area inti supply air bersih" },
  { code: "Z2", name: "Zona 2 - Ciawi", desc: "Zona distribusi selatan, area perumahan dan komersial" },
];

const NODE_TYPES = [
  { code: "SRC", name: "Sumber (Mata Air/Intake)", color: "#00BCD4", category: "Produksi", icon: "💧", desc: "Sumber air baku - mata air, intake sungai, atau reservoir" },
  { code: "PS", name: "Pompa (Pump Station)", color: "#E91E63", category: "Produksi", icon: "⚙️", desc: "Stasiun pompa untuk distribusi tekanan" },
  { code: "RS", name: "Ready SCADA", color: "#FFD700", category: "Produksi", icon: "📡", desc: "Titik pengukuran otomatis via SCADA, real-time monitoring" },
  { code: "RES", name: "Reservoir", color: "#9C27B0", category: "Distribusi", icon: "🏺", desc: "Penampungan air bersih, buffer storage" },
  { code: "DMZ", name: "DMZ Manual", color: "#4CAF50", category: "Distribusi", icon: "📝", desc: "Distribusi dengan pencatatan manual di lapangan" },
  { code: "IRS", name: "Interkoneksi SCADA", color: "#F44336", category: "Interkoneksi", icon: "🔗", desc: "Titik koneksi antar zona, pengukuran otomatis" },
  { code: "IM", name: "Interkoneksi Manual", color: "#D2B48C", category: "Interkoneksi", icon: "🔗", desc: "Titik koneksi antar zona, pengukuran manual" },
  { code: "DMA", name: "DMA", color: "#FF9800", category: "DMA", icon: "📍", desc: "District Metered Area - area pengukuran terpisah" },
  { code: "DM", name: "DMA Manual", color: "#F5DEB3", category: "DMA", icon: "📍", desc: "DMA dengan pencatatan data manual" },
];

const METER_TYPES = [
  { code: "EM", name: "Electromagnetic", icon: "📊", category: "Distribusi", desc: "Meter electromagnetic - pengukuran aliran berbasis medan magnet" },
  { code: "MK", name: "Mekanik", icon: "⚙️", category: "Distribusi", desc: "Meter mekanik - pengukuran aliran berbasis putaran turbin" },
  { code: "US", name: "Ultrasonic", icon: "📡", category: "Interkoneksi", desc: "Meter ultrasonic - pengukuran aliran berbasis gelombang ultrasonic" },
  { code: "VS", name: "Vortex", icon: "🌊", category: "Produksi", desc: "Meter vortex - pengukuran aliran berbasis vortex shedding" },
];

const NODES_DATA = [
  { nodeId: "SRC-MATA-AIR", name: "Mata Air Utama", typeCode: "SRC", zoneCode: "Z1", meterCode: "US", meterVal: 200, maxFlowMeter: 200, scadaCode: "SCADA-001", location: "Gunung Tangkil", sr: 0, desc: "Mata air utama sumber baku air bersih, kedalaman 45m", currentFlowRate: 195, currentPressure: 2.8 },
  { nodeId: "SRC-INTAKE-CIK", name: "Intake Cikereteg", typeCode: "SRC", zoneCode: "Z1", meterCode: "US", meterVal: 150, maxFlowMeter: 150, scadaCode: "SCADA-002", location: "Sungai Cikereteg", sr: 0, desc: "Intake pengambilan air baku dari Sungai Cikereteg", currentFlowRate: 142, currentPressure: 2.5 },
  { nodeId: "PS-IPA-CIK", name: "Pompa IPA Cikereteg", typeCode: "PS", zoneCode: "Z1", meterCode: "EM", meterVal: 120, maxFlowMeter: 120, scadaCode: "SCADA-003", location: "IPA Cikereteg", sr: 0, desc: "Pompa utama IPA, kapasitas 120 L/s", currentFlowRate: 115, currentPressure: 3.8 },
  { nodeId: "RES-RANCAMAYA", name: "Reservoir Rancamaya", typeCode: "RES", zoneCode: "Z1", meterCode: null, meterVal: null, maxFlowMeter: 3000, scadaCode: "SCADA-004", location: "Bukit Rancamaya", sr: 0, desc: "Reservoir penampungan, kapasitas 3000 m³", currentFlowRate: 5, currentPressure: 2.6 },
  { nodeId: "DIST-CIAWI", name: "Distribusi Ciawi", typeCode: "IRS", zoneCode: "Z1", meterCode: "EM", meterVal: 80, maxFlowMeter: 80, scadaCode: "SCADA-010", location: "Jl. Ciawi", sr: 0, desc: "Pipa distribusi utama Ciawi, 12\" dan 8\"", currentFlowRate: 76, currentPressure: 2.4 },
  { nodeId: "DIST-DEKENG", name: "Distribusi Dekeng", typeCode: "IRS", zoneCode: "Z1", meterCode: "EM", meterVal: 60, maxFlowMeter: 60, scadaCode: "SCADA-011", location: "Jl. Dekeng", sr: 0, desc: "Pipa distribusi Dekeng, 8\" Electromagnetic", currentFlowRate: 57, currentPressure: 2.2 },
  { nodeId: "DMA-GG-PEPAYA", name: "DMA GG Pepaya", typeCode: "DMA", zoneCode: "Z1", meterCode: "EM", meterVal: 5, maxFlowMeter: 5, scadaCode: "SCADA-020", location: "GG Pepaya", sr: 469, desc: "DMA GG Pepaya, 469 SR", currentFlowRate: 4.5, currentPressure: 1.8 },
  { nodeId: "DMA-MUARA-SARI", name: "DMA Muara Sari", typeCode: "DMA", zoneCode: "Z1", meterCode: "EM", meterVal: 8, maxFlowMeter: 8, scadaCode: "SCADA-021", location: "Muara Sari", sr: 1221, desc: "DMA Muara Sari, 1221 SR", currentFlowRate: 7.2, currentPressure: 1.9 },
  { nodeId: "DMA-SINDANG-RASA", name: "DMA Sindang Rasa", typeCode: "DMA", zoneCode: "Z1", meterCode: "EM", meterVal: 12, maxFlowMeter: 12, scadaCode: "SCADA-022", location: "Sindang Rasa", sr: 652, desc: "DMA Sindang Rasa, 652 SR", currentFlowRate: 11.3, currentPressure: 2.0 },
  { nodeId: "DMA-BOGOR-BALCONY", name: "DMA Bogor Balcony", typeCode: "DMA", zoneCode: "Z1", meterCode: "EM", meterVal: 5, maxFlowMeter: 5, scadaCode: "SCADA-023", location: "Bogor Balcony", sr: 133, desc: "DMA Bogor Balcony, 133 SR", currentFlowRate: 4.6, currentPressure: 1.7 },
  { nodeId: "DMA-BHAKTI-TARUNA", name: "DMA Bhakti Taruna", typeCode: "DMA", zoneCode: "Z1", meterCode: "EM", meterVal: 8, maxFlowMeter: 8, scadaCode: "SCADA-024", location: "Bhakti Taruna", sr: 476, desc: "DMA Bhakti Taruna, 476 SR", currentFlowRate: 7.4, currentPressure: 1.9 },
  { nodeId: "DMA-SKIP-INTAN", name: "DMA Skip Intan Pakuan", typeCode: "DMA", zoneCode: "Z1", meterCode: "EM", meterVal: 15, maxFlowMeter: 15, scadaCode: "SCADA-025", location: "Intan Pakuan", sr: 403, desc: "DMA Skip Intan Pakuan, 403 SR", currentFlowRate: 14.1, currentPressure: 2.1 },
  { nodeId: "DMA-RIVELLA", name: "DMA Rivella", typeCode: "DMA", zoneCode: "Z1", meterCode: "EM", meterVal: 3, maxFlowMeter: 3, scadaCode: "SCADA-026", location: "Rivella", sr: 798, desc: "DMA Rivella, 798 SR", currentFlowRate: 2.7, currentPressure: 1.6 },
  { nodeId: "DMA-BALCONY-GRANDE", name: "DMA Balcony Grande", typeCode: "DMA", zoneCode: "Z1", meterCode: "EM", meterVal: 2, maxFlowMeter: 2, scadaCode: null, location: "Balcony Grande", sr: 140, desc: "DMA Balcony Grande, 140 SR", currentFlowRate: 1.8, currentPressure: 1.5 },
  { nodeId: "DMA-INTAN-PAKUAN", name: "Intan Pakuan Dsk", typeCode: "DMA", zoneCode: "Z1", meterCode: "EM", meterVal: 50, maxFlowMeter: 50, scadaCode: "SCADA-027", location: "Intan Pakuan", sr: 3824, desc: "Intan Pakuan Dsk, 3824 SR", currentFlowRate: 47.5, currentPressure: 2.3 },
  { nodeId: "DMA-CLUSTER-SUMMIT", name: "DMA Cluster The Summit", typeCode: "DMA", zoneCode: "Z1", meterCode: "EM", meterVal: 3, maxFlowMeter: 3, scadaCode: "SCADA-028", location: "The Summit", sr: 332, desc: "DMA Cluster The Summit, 332 SR", currentFlowRate: 2.8, currentPressure: 1.6 },
  { nodeId: "DMA-UNITEX", name: "DMA Unitex", typeCode: "DMA", zoneCode: "Z1", meterCode: "EM", meterVal: 8, maxFlowMeter: 8, scadaCode: "SCADA-029", location: "Unitex", sr: 416, desc: "DMA Unitex, 416 SR", currentFlowRate: 7.3, currentPressure: 1.8 },
  { nodeId: "DMA-KAMPUNG-RANCAMAYA", name: "DMA Kampung Rancamaya", typeCode: "DMA", zoneCode: "Z1", meterCode: "EM", meterVal: 4, maxFlowMeter: 4, scadaCode: "SCADA-030", location: "Kampung Rancamaya", sr: 1146, desc: "DMA Kampung Rancamaya, 1146 SR", currentFlowRate: 3.6, currentPressure: 1.7 },
  { nodeId: "DMA-BALAI-DESA", name: "DMA Balai Desa", typeCode: "DMA", zoneCode: "Z1", meterCode: "EM", meterVal: 2, maxFlowMeter: 2, scadaCode: "SCADA-031", location: "Balai Desa", sr: 678, desc: "DMA Balai Desa, 678 SR", currentFlowRate: 1.8, currentPressure: 1.5 },
  { nodeId: "DMA-BBR", name: "DMA BBR", typeCode: "DMA", zoneCode: "Z1", meterCode: null, meterVal: null, maxFlowMeter: null, scadaCode: "SCADA-032", location: "BBR", sr: 1339, desc: "DMA BBR, 1339 SR, belum ada meter", currentFlowRate: 0, currentPressure: 1.2 },
  { nodeId: "DMA-PAKUAN-HILLS", name: "DMA Pakuan Hills", typeCode: "DMA", zoneCode: "Z1", meterCode: "EM", meterVal: 4, maxFlowMeter: 4, scadaCode: "SCADA-033", location: "Pakuan Hills", sr: 621, desc: "DMA Pakuan Hills, 621 SR", currentFlowRate: 3.7, currentPressure: 1.7 },
  { nodeId: "DMZ-JALUR-RULITA", name: "Jalur Rulita", typeCode: "DMZ", zoneCode: "Z1", meterCode: "MK", meterVal: 50, maxFlowMeter: 50, scadaCode: "MAN-155", location: "Jl. Rulita", sr: 0, desc: "Pipa distribusi, 8\" Mekanik, pencatatan manual", currentFlowRate: 48, currentPressure: 2.1 },
  { nodeId: "DMZ-GG-PALEM", name: "GG Palem", typeCode: "DMZ", zoneCode: "Z1", meterCode: "MK", meterVal: 20, maxFlowMeter: 20, scadaCode: "MAN-154", location: "GG Palem", sr: 0, desc: "Gangguan pipa, 6\" Mekanik", currentFlowRate: 18, currentPressure: 1.9 },
  { nodeId: "DMZ-DEKENG", name: "Dekeng", typeCode: "DMZ", zoneCode: "Z1", meterCode: "MK", meterVal: 40, maxFlowMeter: 40, scadaCode: "MAN-153", location: "Dekeng", sr: 0, desc: "Pipa distribusi Dekeng, 8\" Mekanik", currentFlowRate: 38, currentPressure: 2.0 },
  { nodeId: "DMZ-WANGUN", name: "Wangun", typeCode: "DMZ", zoneCode: "Z1", meterCode: null, meterVal: null, maxFlowMeter: null, scadaCode: null, location: "Wangun", sr: 0, desc: "Belum ada meter, debit dari pengurangan", currentFlowRate: 0, currentPressure: 0 },
  { nodeId: "SRC-ZONA2", name: "Sumber Zona 2", typeCode: "SRC", zoneCode: "Z2", meterCode: "US", meterVal: 100, maxFlowMeter: 100, scadaCode: "SCADA-101", location: "Zona 2 - Sumber", sr: 0, desc: "Sumber air baku Zona 2", currentFlowRate: 96, currentPressure: 2.4 },
  { nodeId: "RES-ZONA2", name: "Reservoir Zona 2", typeCode: "RES", zoneCode: "Z2", meterCode: null, meterVal: null, maxFlowMeter: 2000, scadaCode: "SCADA-102", location: "Zona 2 - Reservoir", sr: 0, desc: "Reservoir Zona 2, kapasitas 2000 m³", currentFlowRate: 3, currentPressure: 2.2 },
];

const EDGES_DATA = [
  ["SRC-MATA-AIR", "RES-RANCAMAYA", "PIPA UTAMA", 200, 300, "DUCTILE_IRON"],
  ["SRC-INTAKE-CIK", "PS-IPA-CIK", "PIPA UTAMA", 150, 500, "DUCTILE_IRON"],
  ["PS-IPA-CIK", "RES-RANCAMAYA", "PIPA UTAMA", 120, 300, "DUCTILE_IRON"],
  ["RES-RANCAMAYA", "DIST-CIAWI", "PIPA UTAMA", 120, 800, "DUCTILE_IRON"],
  ["RES-RANCAMAYA", "DIST-DEKENG", "PIPA UTAMA", 100, 1200, "DUCTILE_IRON"],
  ["DIST-CIAWI", "DMA-GG-PEPAYA", "DMA", 10, 200, "HDPE"],
  ["DIST-CIAWI", "DMA-MUARA-SARI", "DMA", 15, 300, "HDPE"],
  ["DIST-CIAWI", "DMA-SINDANG-RASA", "DMA", 15, 400, "HDPE"],
  ["DIST-CIAWI", "DMA-BOGOR-BALCONY", "DMA", 8, 150, "HDPE"],
  ["DIST-CIAWI", "DMZ-WANGUN", "DISTRIBUSI", 20, 500, "PVC"],
  ["DIST-DEKENG", "DMA-SKIP-INTAN", "DMA", 15, 200, "HDPE"],
  ["DIST-DEKENG", "DMA-RIVELLA", "DMA", 5, 150, "HDPE"],
  ["DIST-DEKENG", "DMA-INTAN-PAKUAN", "DMA", 50, 400, "DUCTILE_IRON"],
  ["DIST-DEKENG", "DMA-CLUSTER-SUMMIT", "DMA", 5, 150, "HDPE"],
  ["DIST-DEKENG", "DMA-UNITEX", "DMA", 10, 200, "HDPE"],
  ["DIST-DEKENG", "DMA-KAMPUNG-RANCAMAYA", "DMA", 8, 300, "HDPE"],
  ["DIST-DEKENG", "DMA-BALAI-DESA", "DMA", 5, 200, "HDPE"],
  ["DIST-DEKENG", "DMA-BBR", "DMA", 20, 500, "PVC"],
  ["DIST-DEKENG", "DMA-PAKUAN-HILLS", "DMA", 8, 300, "HDPE"],
  ["DMZ-WANGUN", "DMA-MUARA-SARI", "DISTRIBUSI", 8, 300, "PVC"],
  ["DMZ-WANGUN", "DMA-GG-PEPAYA", "DISTRIBUSI", 8, 200, "PVC"],
  ["DMZ-JALUR-RULITA", "DMA-BALAI-DESA", "DISTRIBUSI", 10, 400, "PVC"],
  ["DMZ-JALUR-RULITA", "DMZ-GG-PALEM", "DISTRIBUSI", 10, 200, "PVC"],
  ["DMZ-GG-PALEM", "DMA-KAMPUNG-RANCAMAYA", "DISTRIBUSI", 8, 300, "PVC"],
  ["DMZ-GG-PALEM", "DMZ-DEKENG", "DISTRIBUSI", 10, 400, "PVC"],
  ["DMZ-DEKENG", "DMA-BBR", "DISTRIBUSI", 8, 200, "PVC"],
  ["DMZ-DEKENG", "DMA-PAKUAN-HILLS", "DISTRIBUSI", 8, 300, "PVC"],
  ["DIST-CIAWI", "SRC-ZONA2", "INTERKONEKSI", 100, 2000, "DUCTILE_IRON"],
];

const READINGS_DATA = [
  { nodeId: "SRC-MATA-AIR", produksi: 195, distribusi: 185, billed: 170, pemakaian: 175, notes: "Mata air utama, aliran stabil" },
  { nodeId: "SRC-INTAKE-CIK", produksi: 142, distribusi: 135, billed: 125, pemakaian: 130, notes: "Intake sungai, musim kemarau" },
  { nodeId: "PS-IPA-CIK", produksi: 115, distribusi: 110, billed: 100, pemakaian: 105, notes: "Pompa IPA, operasi normal" },
  { nodeId: "DIST-CIAWI", distribusi: 76, billed: 70, pemakaian: 72, notes: "Distribusi utama Ciawi" },
  { nodeId: "DIST-DEKENG", distribusi: 57, billed: 52, pemakaian: 55, notes: "Distribusi Dekeng" },
  { nodeId: "DMA-GG-PEPAYA", distribusi: 4.5, billed: 4.2, pemakaian: 4.3, notes: "DMA kecil, stabil" },
  { nodeId: "DMA-MUARA-SARI", distribusi: 7.2, billed: 6.8, pemakaian: 7.0, notes: "DMA perumahan besar" },
  { nodeId: "DMA-SINDANG-RASA", distribusi: 11.3, billed: 10.5, pemakaian: 10.8, notes: "DMA komersial" },
  { nodeId: "DMA-INTAN-PAKUAN", distribusi: 47.5, billed: 44, pemakaian: 45.5, notes: "DMA terbesar, banyak SR" },
  { nodeId: "SRC-ZONA2", produksi: 96, distribusi: 90, billed: 85, pemakaian: 88, notes: "Sumber Zona 2" },
];

async function seedZones() {
  const zones = [];
  for (const z of ZONES) {
    const zone = await prisma.zone.upsert({
      where: { code: z.code },
      update: { name: z.name, description: z.desc, targetNRW: 22.0 },
      create: { code: z.code, name: z.name, description: z.desc, targetNRW: 22.0 },
    });
    zones.push(zone);
  }
  console.log(`  ✅ ${zones.length} zones`);
  return zones;
}

async function seedNodeTypes() {
  const nodeTypes = [];
  for (const nt of NODE_TYPES) {
    const type = await prisma.nodeType.upsert({
      where: { code: nt.code },
      update: { name: nt.name, color: nt.color, category: nt.category, icon: nt.icon, description: nt.desc },
      create: { code: nt.code, name: nt.name, color: nt.color, category: nt.category, icon: nt.icon, description: nt.desc },
    });
    nodeTypes.push(type);
  }
  console.log(`  ✅ ${nodeTypes.length} node types`);
  return nodeTypes;
}

async function seedMeterTypes() {
  const meterTypes = [];
  for (const mt of METER_TYPES) {
    const type = await prisma.meterType.upsert({
      where: { code: mt.code },
      update: { name: mt.name, icon: mt.icon, category: mt.category, description: mt.desc },
      create: { code: mt.code, name: mt.name, icon: mt.icon, category: mt.category, description: mt.desc },
    });
    meterTypes.push(type);
  }
  console.log(`  ✅ ${meterTypes.length} meter types`);
  return meterTypes;
}

function calcNodePos(nd, posCounter) {
  const key = nd.typeCode.toLowerCase();
  const posX = posCounter[key] || 500 + Math.random() * 400;
  const posY = 100 + Math.random() * 500;
  posCounter[key] = (posCounter[key] || 500) + 150;
  return { posX, posY };
}

async function seedNodes(nodeTypes, meterTypes, zones) {
  const createdNodes = [];
  const posCounter = { src: 50, ps: 200, res: 350, irs: 500, dma: 700, dmz: 900 };
  for (const nd of NODES_DATA) {
    const type = nodeTypes.find((n) => n.code === nd.typeCode);
    const meter = nd.meterCode ? meterTypes.find((m) => m.code === nd.meterCode) : null;
    const zone = zones.find((z) => z.code === nd.zoneCode);
    if (!type || !zone) continue;

    const { posX, posY } = calcNodePos(nd, posCounter);
    const node = await prisma.node.upsert({
      where: { nodeId: nd.nodeId },
      update: {
        name: nd.name,
        typeId: type.id,
        meterTypeId: meter ? meter.id : null,
        meterTypeValue: nd.meterVal,
        zoneId: zone.id,
        location: nd.location,
        description: nd.desc,
        sr: nd.sr,
        maxFlowMeter: nd.maxFlowMeter,
        scadaCode: nd.scadaCode,
        currentFlowRate: nd.currentFlowRate,
        currentPressure: nd.currentPressure,
      },
      create: {
        nodeId: nd.nodeId,
        name: nd.name,
        typeId: type.id,
        meterTypeId: meter ? meter.id : null,
        meterTypeValue: nd.meterVal,
        zoneId: zone.id,
        location: nd.location,
        description: nd.desc,
        sr: nd.sr,
        maxFlowMeter: nd.maxFlowMeter,
        scadaCode: nd.scadaCode,
        currentFlowRate: nd.currentFlowRate,
        currentPressure: nd.currentPressure,
        posX,
        posY,
      },
    });
    createdNodes.push(node);
  }
  console.log(`  ✅ ${createdNodes.length} nodes`);
  return createdNodes;
}

async function seedEdges(createdNodes) {
  const find = (nodeId) => createdNodes.find((n) => n.nodeId === nodeId);
  let edgeCount = 0;
  for (const [fromId, toId, label, capacity, length, material] of EDGES_DATA) {
    const from = find(fromId),
      to = find(toId);
    if (from && to) {
      await prisma.edge.upsert({
        where: { fromNodeId_toNodeId: { fromNodeId: from.id, toNodeId: to.id } },
        update: { label, capacity, length, material },
        create: { fromNodeId: from.id, toNodeId: to.id, label, capacity, length, material },
      });
      edgeCount++;
    }
  }
  console.log(`  ✅ ${edgeCount} edges`);
  return edgeCount;
}

async function seedReadings(createdNodes) {
  const find = (nodeId) => createdNodes.find((n) => n.nodeId === nodeId);
  let readingCount = 0;
  const now = new Date();
  const periodStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const periodEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);

  for (const rd of READINGS_DATA) {
    const node = find(rd.nodeId);
    if (!node) continue;

    const produksi = rd.produksi || 0;
    const distribusi = rd.distribusi || 0;
    const billed = rd.billed || 0;
    const pemakaian = rd.pemakaian || 0;
    const nrw = distribusi - pemakaian;

    await prisma.reading.upsert({
      where: { nodeId: node.id },
      update: {
        periodStart,
        periodEnd,
        produksi,
        distribusi,
        billed,
        pemakaian,
        nrw,
        notes: rd.notes,
        source: "MANUAL",
      },
      create: {
        nodeId: node.id,
        periodStart,
        periodEnd,
        produksi,
        distribusi,
        billed,
        pemakaian,
        nrw,
        notes: rd.notes,
        source: "MANUAL",
      },
    });
    readingCount++;
  }
  console.log(`  ✅ ${readingCount} readings`);
  return readingCount;
}

async function seedAnnotations(zones) {
  let annotationCount = 0;
  const annotations = [
    { zoneCode: "Z1", posX: 100, posY: 50, width: 250, height: 60, color: "#E3F2FD", label: "Zona Produksi" },
    { zoneCode: "Z1", posX: 600, posY: 50, width: 250, height: 60, color: "#FFF3E0", label: "Zona Distribusi" },
  ];

  for (const a of annotations) {
    const zone = zones.find((z) => z.code === a.zoneCode);
    if (!zone) continue;
    const existing = await prisma.annotation.findFirst({ where: { zoneId: zone.id, label: a.label } });
    if (!existing) {
      await prisma.annotation.create({
        data: { zoneId: zone.id, posX: a.posX, posY: a.posY, width: a.width, height: a.height, color: a.color, label: a.label },
      });
      annotationCount++;
    }
  }
  console.log(`  ✅ ${annotationCount} annotations`);
  return annotationCount;
}

async function seedNrwCalculations(zones) {
  let calcCount = 0;
  const now = new Date();
  const periodStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const periodEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);

  await prisma.nrwCalculation.deleteMany();

  for (const zone of zones) {
    const zoneNodes = await prisma.node.findMany({
      where: { zoneId: zone.id, deletedAt: null },
      include: { reading: true },
    });

    let totalProduksi = 0;
    let totalDistribusi = 0;
    let totalBilled = 0;
    let totalPemakaian = 0;
    let totalSR = 0;

    for (const node of zoneNodes) {
      if (node.reading) {
        totalProduksi += node.reading.produksi || 0;
        totalDistribusi += node.reading.distribusi || 0;
        totalBilled += node.reading.billed || 0;
        totalPemakaian += node.reading.pemakaian || 0;
      }
      totalSR += node.sr || 0;
    }

    const totalNRW = totalDistribusi - totalPemakaian;
    const totalNRWPercent = totalDistribusi > 0 ? (totalNRW / totalDistribusi) * 100 : 0;
    const physicalLoss = totalProduksi > 0 ? ((totalProduksi - totalDistribusi) / totalProduksi) * 100 : 0;
    const commercialLoss = totalDistribusi > 0 ? ((totalDistribusi - totalBilled) / totalDistribusi) * 100 : 0;
    const pemakaianPerSR = totalSR > 0 ? totalPemakaian / totalSR : 0;
    const rasioVsTarget = zone.targetNRW > 0 ? totalNRWPercent / zone.targetNRW : 0;

    await prisma.nrwCalculation.create({
      data: {
        zoneId: zone.id,
        periodStart,
        periodEnd,
        totalProduksi,
        totalDistribusi,
        totalBilled,
        totalPemakaian,
        totalNRW,
        totalNRWPercent,
        physicalLoss,
        commercialLoss,
        totalSR,
        pemakaianPerSR,
        rasioVsTarget,
        calculationMethod: "STANDARD",
        computedBy: "SEED",
      },
    });
    calcCount++;
  }
  console.log(`  ✅ ${calcCount} NRW calculations`);
  return calcCount;
}

async function seedMaster() {
  console.log("🌱 Seeding master data (LITE)...");

  const zones = await seedZones();
  const nodeTypes = await seedNodeTypes();
  const meterTypes = await seedMeterTypes();
  const createdNodes = await seedNodes(nodeTypes, meterTypes, zones);
  const edgeCount = await seedEdges(createdNodes);
  const readingCount = await seedReadings(createdNodes);
  const annotationCount = await seedAnnotations(zones);
  const calcCount = await seedNrwCalculations(zones);

  console.log(
    `\n🎉 Master seed complete: ${zones.length} zones, ${nodeTypes.length} types, ${meterTypes.length} meterTypes, ${createdNodes.length} nodes, ${edgeCount} edges, ${readingCount} readings, ${annotationCount} annotations, ${calcCount} NRW calculations`
  );
}

export { seedMaster };
