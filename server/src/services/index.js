import {
  getAnnotations,
  createAnnotation,
  updateAnnotation,
  deleteAnnotation,
} from "./annotation.service.js";
import {
  hasRole,
  login,
  validateSession,
  changePassword,
  adminResetPassword,
  logout,
  getMe,
} from "./auth.service.js";
import { calculateTotals } from "./calculation.service.js";
import {
  getEdges,
  createEdge,
  bulkCreateEdges,
  suggestTopology,
  updateEdge,
  deleteEdge,
} from "./edge.service.js";
import {
  exportReadingsToCsv,
  exportNrwHistoryToExcel,
  exportNodesToCsv,
  exportZonesToCsv,
} from "./export.service.js";
import {
  getMeterTypes,
  getMeterTypeById,
  createMeterType,
  updateMeterType,
  deleteMeterType,
} from "./meterType.service.js";
import {
  getNodes,
  getNodeById,
  createNode,
  updateNode,
  softDeleteNode,
  hardDeleteNode,
  hardDeleteAllSoftDeleted,
  updatePosition,
  updatePositions,
  updateScadaCode,
  setNodeStatus,
  lockNode,
} from "./node.service.js";
import {
  getNodeTypes,
  getNodeTypeById,
  createNodeType,
  updateNodeType,
  deleteNodeType,
} from "./nodeType.service.js";
import { getNrwHistory, calculateNrw } from "./nrwCalculation.service.js";
import { getReadings, getReadingByNodeId, upsertReading } from "./reading.service.js";
import { validateNodeImport } from "./validation.service.js";
import { getZones, getZoneById, createZone, updateZone, deleteZone } from "./zone.service.js";

export const annotation = { getAnnotations, createAnnotation, updateAnnotation, deleteAnnotation };
export const auth = {
  hasRole,
  login,
  validateSession,
  changePassword,
  adminResetPassword,
  logout,
  getMe,
};
export const calculation = { calculateTotals };
export const edge = {
  getEdges,
  createEdge,
  bulkCreateEdges,
  suggestTopology,
  updateEdge,
  deleteEdge,
};
export const exportService = {
  exportReadingsToCsv,
  exportNrwHistoryToExcel,
  exportNodesToCsv,
  exportZonesToCsv,
};
export const meterType = {
  getMeterTypes,
  getMeterTypeById,
  createMeterType,
  updateMeterType,
  deleteMeterType,
};
export const node = {
  getNodes,
  getNodeById,
  createNode,
  updateNode,
  softDeleteNode,
  hardDeleteNode,
  hardDeleteAllSoftDeleted,
  updatePosition,
  updatePositions,
  updateScadaCode,
  setNodeStatus,
  lockNode,
};
export const nodeType = {
  getNodeTypes,
  getNodeTypeById,
  createNodeType,
  updateNodeType,
  deleteNodeType,
};
export const nrwCalculation = { getNrwHistory, calculateNrw };
export const reading = { getReadings, getReadingByNodeId, upsertReading };
export const validation = { validateNodeImport };
export const zone = { getZones, getZoneById, createZone, updateZone, deleteZone };
