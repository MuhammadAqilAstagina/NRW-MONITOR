import type { Response } from "express";
import { apiResponse } from "../utils/formatters.ts";
import {
  ValidationError,
  UnauthorizedError,
  ForbiddenError,
  NotFoundError,
  ConflictError,
} from "../utils/errors.ts";

function handleError(res: Response, error: unknown) {
  if (error instanceof ValidationError)
    return apiResponse(res, { success: false, error: error.message, status: 400 });
  if (error instanceof UnauthorizedError)
    return apiResponse(res, { success: false, error: error.message, status: 401 });
  if (error instanceof ForbiddenError)
    return apiResponse(res, { success: false, error: error.message, status: 403 });
  if (error instanceof NotFoundError)
    return apiResponse(res, { success: false, error: error.message, status: 404 });
  if (error instanceof ConflictError)
    return apiResponse(res, { success: false, error: error.message, status: 409 });
  console.error("Route error:", error);
  return apiResponse(res, {
    success: false,
    error: error instanceof Error && error.message ? error.message : "Internal server error",
    status: 500,
  });
}

export { handleError };
