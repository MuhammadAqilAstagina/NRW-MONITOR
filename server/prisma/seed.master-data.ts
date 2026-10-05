import { PrismaClient } from "@prisma/client";
const p = new PrismaClient();

async function main() {
  await p.meterType.createMany({
    data: [
      { code: "EM", name: "Electromagnetic", icon: "📊", category: "Distribusi", description: "Meter electromagnetic - pengukuran aliran berbasis medan magnet" },
      { code: "MK", name: "Mekanik", icon: "🔧", category: "Distribusi", description: "Meter mekanik - pengukuran aliran berbasis putaran turbin" },
      { code: "US", name: "Ultrasonic", icon: "📡", category: "Interkoneksi", description: "Meter ultrasonic - pengukuran aliran berbasis gelombang ultrasonic" },
    ],
    skipDuplicates: true,
  });

  await p.nodeType.createMany({
    data: [
      { code: "SRC", name: "Sumber (Mata Air/Intake)", color: "#00BCD4", category: "Produksi", description: "Sumber air baku - mata air, intake sungai, atau reservoir", icon: "💧" },
      { code: "PS", name: "Pompa (Pump Station)", color: "#E91E63", category: "Produksi", description: "Stasiun pompa untuk distribusi tekanan", icon: "🔧" },
      { code: "RS", name: "Ready SCADA", color: "#FFD700", category: "Produksi", description: "Titik pengukuran otomatis via SCADA, real-time monitoring", icon: "📡" },
      { code: "RES", name: "Reservoir", color: "#9C27B0", category: "Distribusi", description: "Penampungan air bersih, buffer storage", icon: "🏺" },
      { code: "DMZ", name: "DMZ Manual", color: "#4CAF50", category: "Distribusi", description: "Distribusi dengan pencatatan manual di lapangan", icon: "📝" },
      { code: "IRS", name: "Interkoneksi SCADA", color: "#F44336", category: "Interkoneksi", description: "Titik koneksi antar zona, pengukuran otomatis", icon: "🔗" },
      { code: "IM", name: "Interkoneksi Manual", color: "#D2B48C", category: "Interkoneksi", description: "Titik koneksi antar zona, pengukuran manual", icon: "🔗" },
      { code: "DMA", name: "DMA", color: "#FF9800", category: "DMA", description: "District Metered Area - area pengukuran terpisah", icon: "📍" },
      { code: "DM", name: "DMA Manual", color: "#F5DEB3", category: "DMA", description: "DMA dengan pencatatan data manual", icon: "📝" },
    ],
    skipDuplicates: true,
  });

  console.log("✅ Master data seeded");
  await p.$disconnect();
}

main().catch(console.error).finally(() => p.$disconnect());