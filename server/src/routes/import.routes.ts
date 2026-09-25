import express, { type Request, type Response } from "express";
import multer from "multer";
import { parse } from "csv-parse";
import { authenticate, requireRole } from "../middleware/auth.ts";
import prisma from "../lib/prisma.ts";
import { cacheDelPattern } from "../lib/redis.ts";

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 1024 * 1024 } });

interface ImportRow {
  nodeId?: string;
  name?: string;
  typeId?: string | number;
  typeCode?: string;
  zoneId?: string | number;
  zoneCode?: string;
  sr?: string | number;
  maxFlowMeter?: string | number;
  scadaCode?: string;
  meterType?: string;
  [key: string]: unknown;
}

interface NodeRowData {
  nodeId: string;
  name: string;
  typeId: number;
  zoneId: number | null;
  sr: number | null;
  maxFlowMeter: number | null;
  scadaCode: string | null;
  meterTypeId?: number;
}

async function parseCsv(buffer: Buffer) {
  const csvContent = buffer.toString("utf-8");
  const records: Array<Record<string, unknown>> = [];
  const parser = parse(csvContent, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
    relax_column_count: true,
  });
  for await (const record of parser) {
    records.push(record);
  }
  return records;
}

function detectTypeFromPrefix(nodeId: string) {
  const prefix = nodeId.split("-")[0];
  return prefix === "DIST" ? "IRS" : prefix;
}

function isSimulationFormat(records: Array<Record<string, unknown>>) {
  if (!records || records.length === 0) return false;
  const headers = Object.keys(records[0]);
  return (
    headers.includes("baseFlow") || headers.includes("variance") || headers.includes("profile")
  );
}

function validateHeaders(records: Array<Record<string, unknown>>) {
  const csvHeaders = Object.keys(records[0]);
  const simulation = isSimulationFormat(records);

  if (simulation) {
    if (!csvHeaders.includes("nodeId")) {
      return ["nodeId"];
    }
    return [];
  }

  const requiredColumns = ["nodeId", "name"];
  const missing = requiredColumns.filter((col) => !csvHeaders.includes(col));

  if (!csvHeaders.includes("typeId") && !csvHeaders.includes("typeCode")) {
    missing.push("typeId (or typeCode)");
  }

  return missing;
}

async function createNodeFromRow(
  row: ImportRow,
  simulation: boolean
): Promise<{ error?: string; created?: boolean }> {
  if (!row.nodeId) {
    return { error: "nodeId wajib diisi" };
  }

  const name = row.name || row.nodeId;
  let typeCode = row.typeCode;
  if (!typeCode && row.typeId) {
    const t = await prisma.nodeType.findUnique({
      where: { id: Number.parseInt(String(row.typeId)) },
    });
    if (t) typeCode = t.code;
  }
  if (!typeCode && simulation) {
    typeCode = detectTypeFromPrefix(row.nodeId);
  }
  if (!typeCode) {
    return { error: "typeId atau typeCode wajib diisi" };
  }

  const existing = await prisma.node.findUnique({ where: { nodeId: row.nodeId } });
  if (existing) {
    return { error: `nodeId "${row.nodeId}" sudah ada` };
  }

  const nodeType = await prisma.nodeType.findFirst({ where: { code: typeCode } });
  if (!nodeType) {
    return { error: `Tipe node "${typeCode}" tidak ditemukan` };
  }

  let zone = null;
  if (row.zoneId || row.zoneCode) {
    zone = await prisma.zone.findFirst({
      where: {
        id: Number.parseInt(String(row.zoneId)) || undefined,
        code: row.zoneCode || undefined,
        deletedAt: null,
      },
    });
  }

  const nodeData: NodeRowData = {
    nodeId: row.nodeId,
    name,
    typeId: nodeType.id,
    zoneId: zone?.id || null,
    sr: row.sr ? Number.parseInt(String(row.sr)) : null,
    maxFlowMeter: row.maxFlowMeter ? Number.parseFloat(String(row.maxFlowMeter)) : null,
    scadaCode: row.scadaCode || null,
  };

  if (row.meterType) {
    const mt = await prisma.meterType.findFirst({
      where: { code: row.meterType, deletedAt: null },
    });
    if (!mt) return { error: `Tipe meter "${row.meterType}" tidak ditemukan` };
    nodeData.meterTypeId = mt.id;
  }

  await prisma.node.create({ data: nodeData });

  return { created: true };
}

router.post(
  "/nodes",
  authenticate,
  requireRole("ADMIN"),
  upload.single("file"),
  async (req: Request<Record<string, string>>, res: Response) => {
    if (!req.file) {
      return res.status(400).json({ success: false, error: "File CSV tidak ditemukan" });
    }

    let records: Array<Record<string, unknown>> = [];
    try {
      records = await parseCsv(req.file.buffer);
    } catch (e) {
      return res
        .status(400)
        .json({
          success: false,
          error: "Format CSV tidak valid: " + (e instanceof Error ? e.message : String(e)),
        });
    }

    if (records.length === 0) {
      return res
        .status(400)
        .json({ success: false, error: "CSV kosong atau tidak memiliki data baris" });
    }

    const missingColumns = validateHeaders(records);
    if (missingColumns.length > 0) {
      return res.status(400).json({
        success: false,
        error: `Kolom wajib tidak ditemukan: ${missingColumns.join(", ")}`,
      });
    }

    const simulation = isSimulationFormat(records);
    let created = 0;
    let skipped = 0;
    const errors: Array<{ row: number; message: string }> = [];

    for (let i = 0; i < records.length; i++) {
      try {
        const result = await createNodeFromRow(records[i], simulation);
        if (result.error) {
          errors.push({ row: i + 2, message: result.error });
          skipped++;
        } else {
          created++;
        }
      } catch (e) {
        errors.push({ row: i + 2, message: e instanceof Error ? e.message : String(e) });
        skipped++;
      }
    }

    if (created > 0) {
      await cacheDelPattern("nrw:nodes:*");
      await cacheDelPattern("nrw:totals:*");
      try {
        const io = req.app.get("io");
        if (io) io.emit("node:created", {});
      } catch {
        /* ignore */
      }
    }

    res.json({
      success: true,
      data: {
        total: records.length,
        created,
        skipped,
        errors: errors.slice(0, 50),
        format: simulation ? "simulation" : "standard",
      },
    });
  }
);

export default router;
