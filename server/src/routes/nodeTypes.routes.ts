import express, { type Request, type Response } from "express";
import { apiResponse } from "../utils/formatters.ts";
import { nodeType as nodeTypeService } from "../services/index.ts";
import { requireRole } from "../middleware/auth.ts";
import { handleError } from "../middleware/errorHandler.ts";

const router = express.Router();

router.get("/", async (req: Request<Record<string, string>>, res: Response) => {
  try {
    const types = await nodeTypeService.getNodeTypes();
    apiResponse(res, { data: types });
  } catch (error) {
    handleError(res, error);
  }
});

router.post(
  "/",
  requireRole("OPERATOR"),
  async (req: Request<Record<string, string>>, res: Response) => {
    try {
      const type = await nodeTypeService.createNodeType(req.body);
      apiResponse(res, { data: type, status: 201 });
    } catch (error) {
      handleError(res, error);
    }
  }
);

router.put(
  "/:id",
  requireRole("OPERATOR"),
  async (req: Request<Record<string, string>>, res: Response) => {
    try {
      const type = await nodeTypeService.updateNodeType(req.params.id, req.body);
      apiResponse(res, { data: type });
    } catch (error) {
      handleError(res, error);
    }
  }
);

router.delete(
  "/:id",
  requireRole("OPERATOR"),
  async (req: Request<Record<string, string>>, res: Response) => {
    try {
      const result = await nodeTypeService.deleteNodeType(req.params.id);
      apiResponse(res, { data: result });
    } catch (error) {
      handleError(res, error);
    }
  }
);

export default router;
