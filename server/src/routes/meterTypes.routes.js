import express from "express";
import { apiResponse } from "../utils/formatters.js";
import { meterType as meterTypeService } from "../services/index.js";
import { requireRole } from "../middleware/auth.js";
import { handleError } from "../middleware/errorHandler.js";

const router = express.Router();

router.get("/", async (req, res) => {
  try {
    const meterTypes = await meterTypeService.getMeterTypes();
    apiResponse(res, { data: meterTypes });
  } catch (error) {
    handleError(res, error);
  }
});

router.get("/:id", async (req, res) => {
  try {
    const meterType = await meterTypeService.getMeterTypeById(req.params.id);
    apiResponse(res, { data: meterType });
  } catch (error) {
    handleError(res, error);
  }
});

router.post("/", requireRole("ADMIN"), async (req, res) => {
  try {
    const meterType = await meterTypeService.createMeterType(req.body);
    apiResponse(res, { data: meterType, status: 201 });
  } catch (error) {
    handleError(res, error);
  }
});

router.put("/:id", requireRole("ADMIN"), async (req, res) => {
  try {
    const meterType = await meterTypeService.updateMeterType(req.params.id, req.body);
    apiResponse(res, { data: meterType });
  } catch (error) {
    handleError(res, error);
  }
});

router.delete("/:id", requireRole("ADMIN"), async (req, res) => {
  try {
    const result = await meterTypeService.deleteMeterType(req.params.id);
    apiResponse(res, { data: result });
  } catch (error) {
    handleError(res, error);
  }
});

export default router;
