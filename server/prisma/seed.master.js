const { PrismaClient } = require("@prisma/client");
const crypto = require("node:crypto");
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
  // ===== ZONA 1 - PRODUKSI (AUTO) =====
  {
    nodeId: "SRC-MATA-AIR",
    name: "Mata Air Utama",
    typeCode: "SRC",
    zoneCode: "Z1",
    meterCode: "US",
    meterVal: 200,
    flowMeter: 200,
    scadaCode: "SCADA-001",
    location: "Gunung Tangkil",
    dataMode: "AUTO",
    threshMin: 50,
    threshMax: 250,
    sr: 0,
    desc: "Mata air utama sumber baku air bersih, kedalaman 45m",
  },
  {
    nodeId: "SRC-INTAKE-CIK",
    name: "Intake Cikereteg",
    typeCode: "SRC",
    zoneCode: "Z1",
    meterCode: "US",
    meterVal: 150,
    flowMeter: 150,
    scadaCode: "SCADA-002",
    location: "Sungai Cikereteg",
    dataMode: "AUTO",
    threshMin: 30,
    threshMax: 180,
    sr: 0,
    desc: "Intake pengambilan air baku dari Sungai Cikereteg",
  },
  {
    nodeId: "PS-IPA-CIK",
    name: "Pompa IPA Cikereteg",
    typeCode: "PS",
    zoneCode: "Z1",
    meterCode: "EM",
    meterVal: 120,
    flowMeter: 120,
    scadaCode: "SCADA-003",
    location: "IPA Cikereteg",
    dataMode: "AUTO",
    threshMin: 20,
    threshMax: 130,
    sr: 0,
    desc: "Pompa utama IPA, kapasitas 120 L/s",
  },
  {
    nodeId: "RES-RANCAMAYA",
    name: "Reservoir Rancamaya",
    typeCode: "RES",
    zoneCode: "Z1",
    meterCode: null,
    meterVal: null,
    flowMeter: 3000,
    scadaCode: "SCADA-004",
    location: "Bukit Rancamaya",
    dataMode: "HYBRID",
    threshMin: 100,
    threshMax: 3500,
    sr: 0,
    desc: "Reservoir penampungan, kapasitas 3000 m³",
  },

  // ===== ZONA 1 - DISTRIBUSI (AUTO) =====
  {
    nodeId: "DIST-CIAWI",
    name: "Distribusi Ciawi",
    typeCode: "IRS",
    zoneCode: "Z1",
    meterCode: "EM",
    meterVal: 80,
    flowMeter: 80,
    scadaCode: "SCADA-010",
    location: "Jl. Ciawi",
    dataMode: "AUTO",
    threshMin: 10,
    threshMax: 100,
    sr: 0,
    desc: 'Pipa distribusi utama Ciawi, 12" dan 8"',
  },
  {
    nodeId: "DIST-DEKENG",
    name: "Distribusi Dekeng",
    typeCode: "IRS",
    zoneCode: "Z1",
    meterCode: "EM",
    meterVal: 60,
    flowMeter: 60,
    scadaCode: "SCADA-011",
    location: "Jl. Dekeng",
    dataMode: "AUTO",
    threshMin: 5,
    threshMax: 80,
    sr: 0,
    desc: 'Pipa distribusi Dekeng, 8" Electromagnetic',
  },

  // ===== ZONA 1 - DMA (HYBRID - Auto + Manual) =====
  {
    nodeId: "DMA-GG-PEPAYA",
    name: "DMA GG Pepaya",
    typeCode: "DMA",
    zoneCode: "Z1",
    meterCode: "EM",
    meterVal: 5,
    flowMeter: 5,
    scadaCode: "SCADA-020",
    location: "GG Pepaya",
    dataMode: "HYBRID",
    threshMin: 0.5,
    threshMax: 8,
    sr: 469,
    desc: "DMA GG Pepaya, 469 SR",
  },
  {
    nodeId: "DMA-MUARA-SARI",
    name: "DMA Muara Sari",
    typeCode: "DMA",
    zoneCode: "Z1",
    meterCode: "EM",
    meterVal: 8,
    flowMeter: 8,
    scadaCode: "SCADA-021",
    location: "Muara Sari",
    dataMode: "HYBRID",
    threshMin: 1,
    threshMax: 12,
    sr: 1221,
    desc: "DMA Muara Sari, 1221 SR",
  },
  {
    nodeId: "DMA-SINDANG-RASA",
    name: "DMA Sindang Rasa",
    typeCode: "DMA",
    zoneCode: "Z1",
    meterCode: "EM",
    meterVal: 12,
    flowMeter: 12,
    scadaCode: "SCADA-022",
    location: "Sindang Rasa",
    dataMode: "HYBRID",
    threshMin: 1,
    threshMax: 15,
    sr: 652,
    desc: "DMA Sindang Rasa, 652 SR",
  },
  {
    nodeId: "DMA-BOGOR-BALCONY",
    name: "DMA Bogor Balcony",
    typeCode: "DMA",
    zoneCode: "Z1",
    meterCode: "EM",
    meterVal: 5,
    flowMeter: 5,
    scadaCode: "SCADA-023",
    location: "Bogor Balcony",
    dataMode: "HYBRID",
    threshMin: 0.5,
    threshMax: 8,
    sr: 133,
    desc: "DMA Bogor Balcony, 133 SR",
  },
  {
    nodeId: "DMA-BHAKTI-TARUNA",
    name: "DMA Bhakti Taruna",
    typeCode: "DMA",
    zoneCode: "Z1",
    meterCode: "EM",
    meterVal: 8,
    flowMeter: 8,
    scadaCode: "SCADA-024",
    location: "Bhakti Taruna",
    dataMode: "HYBRID",
    threshMin: 1,
    threshMax: 12,
    sr: 476,
    desc: "DMA Bhakti Taruna, 476 SR",
  },
  {
    nodeId: "DMA-SKIP-INTAN",
    name: "DMA Skip Intan Pakuan",
    typeCode: "DMA",
    zoneCode: "Z1",
    meterCode: "EM",
    meterVal: 15,
    flowMeter: 15,
    scadaCode: "SCADA-025",
    location: "Intan Pakuan",
    dataMode: "HYBRID",
    threshMin: 2,
    threshMax: 20,
    sr: 403,
    desc: "DMA Skip Intan Pakuan, 403 SR",
  },
  {
    nodeId: "DMA-RIVELLA",
    name: "DMA Rivella",
    typeCode: "DMA",
    zoneCode: "Z1",
    meterCode: "EM",
    meterVal: 3,
    flowMeter: 3,
    scadaCode: "SCADA-026",
    location: "Rivella",
    dataMode: "HYBRID",
    threshMin: 0.2,
    threshMax: 5,
    sr: 798,
    desc: "DMA Rivella, 798 SR",
  },
  {
    nodeId: "DMA-BALCONY-GRANDE",
    name: "DMA Balcony Grande",
    typeCode: "DMA",
    zoneCode: "Z1",
    meterCode: "EM",
    meterVal: 2,
    flowMeter: 2,
    scadaCode: null,
    location: "Balcony Grande",
    dataMode: "MANUAL",
    threshMin: 0.1,
    threshMax: 3,
    sr: 140,
    desc: "DMA Balcony Grande, 140 SR",
    pumpStatus: "OFFLINE",
  },
  {
    nodeId: "DMA-INTAN-PAKUAN",
    name: "Intan Pakuan Dsk",
    typeCode: "DMA",
    zoneCode: "Z1",
    meterCode: "EM",
    meterVal: 50,
    flowMeter: 50,
    scadaCode: "SCADA-027",
    location: "Intan Pakuan",
    dataMode: "HYBRID",
    threshMin: 5,
    threshMax: 60,
    sr: 3824,
    desc: "Intan Pakuan Dsk, 3824 SR",
  },
  {
    nodeId: "DMA-CLUSTER-SUMMIT",
    name: "DMA Cluster The Summit",
    typeCode: "DMA",
    zoneCode: "Z1",
    meterCode: "EM",
    meterVal: 3,
    flowMeter: 3,
    scadaCode: "SCADA-028",
    location: "The Summit",
    dataMode: "HYBRID",
    threshMin: 0.3,
    threshMax: 5,
    sr: 332,
    desc: "DMA Cluster The Summit, 332 SR",
  },
  {
    nodeId: "DMA-UNITEX",
    name: "DMA Unitex",
    typeCode: "DMA",
    zoneCode: "Z1",
    meterCode: "EM",
    meterVal: 8,
    flowMeter: 8,
    scadaCode: "SCADA-029",
    location: "Unitex",
    dataMode: "HYBRID",
    threshMin: 1,
    threshMax: 12,
    sr: 416,
    desc: "DMA Unitex, 416 SR",
  },
  {
    nodeId: "DMA-KAMPUNG-RANCAMAYA",
    name: "DMA Kampung Rancamaya",
    typeCode: "DMA",
    zoneCode: "Z1",
    meterCode: "EM",
    meterVal: 4,
    flowMeter: 4,
    scadaCode: "SCADA-030",
    location: "Kampung Rancamaya",
    dataMode: "HYBRID",
    threshMin: 0.5,
    threshMax: 6,
    sr: 1146,
    desc: "DMA Kampung Rancamaya, 1146 SR",
  },
  {
    nodeId: "DMA-BALAI-DESA",
    name: "DMA Balai Desa",
    typeCode: "DMA",
    zoneCode: "Z1",
    meterCode: "EM",
    meterVal: 2,
    flowMeter: 2,
    scadaCode: "SCADA-031",
    location: "Balai Desa",
    dataMode: "HYBRID",
    threshMin: 0.2,
    threshMax: 3,
    sr: 678,
    desc: "DMA Balai Desa, 678 SR",
  },
  {
    nodeId: "DMA-BBR",
    name: "DMA BBR",
    typeCode: "DMA",
    zoneCode: "Z1",
    meterCode: null,
    meterVal: null,
    flowMeter: null,
    scadaCode: "SCADA-032",
    location: "BBR",
    dataMode: "MANUAL",
    threshMin: null,
    threshMax: null,
    sr: 1339,
    desc: "DMA BBR, 1339 SR, belum ada meter",
  },
  {
    nodeId: "DMA-PAKUAN-HILLS",
    name: "DMA Pakuan Hills",
    typeCode: "DMA",
    zoneCode: "Z1",
    meterCode: "EM",
    meterVal: 4,
    flowMeter: 4,
    scadaCode: "SCADA-033",
    location: "Pakuan Hills",
    dataMode: "HYBRID",
    threshMin: 0.5,
    threshMax: 6,
    sr: 621,
    desc: "DMA Pakuan Hills, 621 SR",
  },

  // ===== ZONA 1 - MANUAL =====
  {
    nodeId: "DMZ-JALUR-RULITA",
    name: "Jalur Rulita",
    typeCode: "DMZ",
    zoneCode: "Z1",
    meterCode: "MK",
    meterVal: 50,
    flowMeter: 50,
    scadaCode: "MAN-155",
    location: "Jl. Rulita",
    dataMode: "MANUAL",
    threshMin: 5,
    threshMax: 70,
    sr: 0,
    desc: 'Pipa distribusi, 8" Mekanik, pencatatan manual',
  },
  {
    nodeId: "DMZ-GG-PALEM",
    name: "GG Palem",
    typeCode: "DMZ",
    zoneCode: "Z1",
    meterCode: "MK",
    meterVal: 20,
    flowMeter: 20,
    scadaCode: "MAN-154",
    location: "GG Palem",
    dataMode: "MANUAL",
    threshMin: 2,
    threshMax: 30,
    sr: 0,
    desc: 'Gangguan pipa, 6" Mekanik',
  },
  {
    nodeId: "DMZ-DEKENG",
    name: "Dekeng",
    typeCode: "DMZ",
    zoneCode: "Z1",
    meterCode: "MK",
    meterVal: 40,
    flowMeter: 40,
    scadaCode: "MAN-153",
    location: "Dekeng",
    dataMode: "MANUAL",
    threshMin: 3,
    threshMax: 50,
    sr: 0,
    desc: 'Pipa distribusi Dekeng, 8" Mekanik',
  },
  {
    nodeId: "DMZ-WANGUN",
    name: "Wangun",
    typeCode: "DMZ",
    zoneCode: "Z1",
    meterCode: null,
    meterVal: null,
    flowMeter: null,
    scadaCode: null,
    location: "Wangun",
    dataMode: "MANUAL",
    threshMin: null,
    threshMax: null,
    sr: 0,
    desc: "Belum ada meter, debit dari pengurangan",
    pumpStatus: "OFFLINE",
  },

  // ===== ZONA 2 =====
  {
    nodeId: "SRC-ZONA2",
    name: "Sumber Zona 2",
    typeCode: "SRC",
    zoneCode: "Z2",
    meterCode: "US",
    meterVal: 100,
    flowMeter: 100,
    scadaCode: "SCADA-101",
    location: "Zona 2 - Sumber",
    dataMode: "AUTO",
    threshMin: 20,
    threshMax: 120,
    sr: 0,
    desc: "Sumber air baku Zona 2",
  },
  {
    nodeId: "RES-ZONA2",
    name: "Reservoir Zona 2",
    typeCode: "RES",
    zoneCode: "Z2",
    meterCode: null,
    meterVal: null,
    flowMeter: 2000,
    scadaCode: "SCADA-102",
    location: "Zona 2 - Reservoir",
    dataMode: "AUTO",
    threshMin: 50,
    threshMax: 2500,
    sr: 0,
    desc: "Reservoir Zona 2, kapasitas 2000 m³",
  },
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

const API_TOKENS = [
  { name: "Simulator-Zone1", scopes: ["telemetry:ingest"], allowedZones: [1] },
  { name: "Simulator-Zone2", scopes: ["telemetry:ingest"], allowedZones: [2] },
  { name: "SCADA-Gateway", scopes: ["telemetry:ingest", "telemetry:read", "nodes:read", "config:write"], allowedZones: [] },
  { name: "Mobile-App", scopes: ["telemetry:read", "nodes:read", "readings:read", "audit:read"], allowedZones: [] },
  { name: "Dashboard-ReadOnly", scopes: ["telemetry:read", "nodes:read", "readings:read"], allowedZones: [] },
];

async function seedZones() {
  const zones = [];
  for (const z of ZONES) {
    const zone = await prisma.zone.upsert({
      where: { code: z.code },
      update: { name: z.name, description: z.desc },
      create: { code: z.code, name: z.name, description: z.desc },
    });
    zones.push(zone);
    await prisma.dmaConfig.upsert({
      where: { zoneId: zone.id },
      update: { targetNRW: 22.0, minPressure: 1.5, maxPressure: 5.5, operatingHoursStart: 6, operatingHoursEnd: 22, alertFlowMin: 10, alertFlowMax: 150, alertPressureMin: 1.0, alertPressureMax: 6.0 },
      create: { zoneId: zone.id, targetNRW: 22.0, minPressure: 1.5, maxPressure: 5.5, operatingHoursStart: 6, operatingHoursEnd: 22, alertFlowMin: 10, alertFlowMax: 150, alertPressureMin: 1.0, alertPressureMax: 6.0 },
    });
  }
  console.log(`  ✅ ${zones.length} zones + DMA configs`);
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
        flowMeter: nd.flowMeter,
        scadaCode: nd.scadaCode,
        dataMode: nd.dataMode,
        thresholdMin: nd.threshMin,
        thresholdMax: nd.threshMax,
        ...(nd.pumpStatus ? { pumpStatus: nd.pumpStatus } : {}),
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
        flowMeter: nd.flowMeter,
        scadaCode: nd.scadaCode,
        dataMode: nd.dataMode,
        thresholdMin: nd.threshMin,
        thresholdMax: nd.threshMax,
        pumpStatus: nd.pumpStatus || "OFF",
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

async function seedSensors(createdNodes) {
  const nodesWithMeter = createdNodes.filter((n) => n.meterTypeId);
  let sensorCount = 0;
  for (const node of nodesWithMeter) {
    const sensorType = node.dataMode === "AUTO" || node.dataMode === "HYBRID" ? "FLOW_PRESSURE" : "PRESSURE_ONLY";
    const prefix = `SENSOR-${node.nodeId}`;
    await prisma.sensorDevice.upsert({
      where: { deviceId: prefix },
      update: { nodeId: node.id, sensorType, protocol: "HTTP", firmwareVersion: "2.1.4", isActive: true },
      create: {
        deviceId: prefix,
        nodeId: node.id,
        sensorType,
        protocol: "HTTP",
        firmwareVersion: "2.1.4",
        hardwareVersion: "HW-1.0",
        installDate: new Date("2024-01-15"),
        batteryLevel: 95,
        signalStrength: -55,
        config: { samplingInterval: 30, unit: "L/s", calibrationFactor: 1.0 },
        isActive: true,
      },
    });
    sensorCount++;
  }
  console.log(`  ✅ ${sensorCount} sensor devices`);
  return sensorCount;
}

async function seedApiTokens() {
  let tokenCount = 0;
  for (const t of API_TOKENS) {
    const shortName = t.name
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "")
      .slice(0, 16);
    const prefix = `sk_${shortName}_`;
    const rawToken = prefix + crypto.randomBytes(24).toString("hex");
    const hash = require("bcryptjs").hashSync(rawToken, 10);
    await prisma.apiToken.upsert({
      where: { tokenPrefix: prefix },
      update: { name: t.name, tokenHash: hash, scopes: t.scopes, allowedZones: t.allowedZones, isActive: true },
      create: { name: t.name, tokenHash: hash, tokenPrefix: prefix, scopes: t.scopes, allowedZones: t.allowedZones },
    });
    console.log(`  🔑 ${t.name}: ${prefix}${rawToken.slice(prefix.length)}...`);
    tokenCount++;
  }
  console.log(`  ✅ ${tokenCount} API tokens`);
  return tokenCount;
}

const OPERATORS = [
  { id: "OP-001", name: "Budi Santoso" },
  { id: "OP-002", name: "Siti Rahmawati" },
  { id: "OP-003", name: "Ahmad Fauzi" },
];

async function seedManualReadings(createdNodes) {
  const dmaNodes = createdNodes.filter((n) => {
    const nd = NODES_DATA.find((d) => d.nodeId === n.nodeId);
    return nd && (nd.typeCode === "DMA" || nd.typeCode === "DM");
  });
  let manualCount = 0;
  for (const node of dmaNodes) {
    const nd = NODES_DATA.find((d) => d.nodeId === node.nodeId);
    const baseFlow = node.flowMeter || (nd?.typeCode === "DMA" ? 5 : 2);
    for (let d = 29; d >= 0; d--) {
      const date = new Date();
      date.setDate(date.getDate() - d);
      const variation = 0.8 + Math.random() * 0.4;
      const op = OPERATORS[Math.floor(Math.random() * OPERATORS.length)];
      await prisma.manualReading.create({
        data: {
          nodeId: node.id,
          operatorId: op.id,
          operatorName: op.name,
          flowRate: Math.round(baseFlow * variation * 100) / 100,
          pressure: Math.round((2 + Math.random() * 2) * 100) / 100,
          notes: "Pembacaan manual harian",
          recordedAt: new Date(date.setHours(7, 0, 0)),
        },
      });
      manualCount++;
    }
  }
  console.log(`  ✅ ${manualCount} manual readings`);
  return manualCount;
}

async function seedMaster() {
  console.log("🌱 Seeding master data...");

  const zones = await seedZones();
  const nodeTypes = await seedNodeTypes();
  const meterTypes = await seedMeterTypes();
  const createdNodes = await seedNodes(nodeTypes, meterTypes, zones);
  const edgeCount = await seedEdges(createdNodes);
  const sensorCount = await seedSensors(createdNodes);
  const tokenCount = await seedApiTokens();
  const manualCount = await seedManualReadings(createdNodes);

  await prisma.auditLog.create({
    data: {
      entityType: "SYSTEM",
      entityId: "SEED",
      action: "INIT",
      newData: { zones: zones.length, nodes: createdNodes.length, sensors: sensorCount, tokens: tokenCount },
      actorId: "SYSTEM",
      actorType: "SYSTEM",
    },
  });
  console.log("  ✅ Audit log entry");

  console.log(
    `\n🎉 Master seed complete: ${zones.length} zones, ${nodeTypes.length} types, ${meterTypes.length} meterTypes, ${createdNodes.length} nodes, ${edgeCount} edges, ${sensorCount} sensors, ${tokenCount} tokens, ${manualCount} manual readings`
  );
}

module.exports = { seedMaster };

if (require.main === module) {
  seedMaster()
    .then(() => prisma.$disconnect())
    .catch(async (e) => {
      console.error("❌ Seed failed:", e);
      await prisma.$disconnect();
      process.exit(1);
    });
}
