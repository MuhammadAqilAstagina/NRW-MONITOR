import {
  getAnnotations,
  createAnnotation,
  updateAnnotation,
  deleteAnnotation,
} from "./annotation.service.ts";
import {
  hasRole,
  login,
  validateSession,
  changePassword,
  createOperator,
  updateOwnProfile,
  getUsers,
  logout,
  getMe,
} from "./auth.service.ts";
import { calculateTotals } from "./calculation.service.ts";
import {
  getEdges,
  createEdge,
  bulkCreateEdges,
  suggestTopology,
  updateEdge,
  deleteEdge,
} from "./edge.service.ts";
import {
  exportReadingsToCsv,
  exportNrwHistoryToExcel,
  exportNodesToCsv,
  exportZonesToCsv,
} from "./export.service.ts";
import {
  getMeterTypes,
  getMeterTypeById,
  createMeterType,
  updateMeterType,
  deleteMeterType,
} from "./meterType.service.ts";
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
} from "./node.service.ts";
import {
  getNodeTypes,
  getNodeTypeById,
  createNodeType,
  updateNodeType,
  deleteNodeType,
} from "./nodeType.service.ts";
import { getNrwHistory, calculateNrw } from "./nrwCalculation.service.ts";
import { getReadings, getReadingByNodeId, upsertReading } from "./reading.service.ts";
import { getZoneThresholdStatus } from "./threshold.service.ts";
import { validateNodeImport } from "./validation.service.ts";
import { getZones, getZoneById, createZone, updateZone, deleteZone } from "./zone.service.ts";

export const annotation = { getAnnotations, createAnnotation, updateAnnotation, deleteAnnotation };
export const auth = {
  hasRole,
  login,
  validateSession,
  changePassword,
  createOperator,
  updateOwnProfile,
  getUsers,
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
export const threshold = { getZoneThresholdStatus };
export const validation = { validateNodeImport };
export const zone = { getZones, getZoneById, createZone, updateZone, deleteZone };
