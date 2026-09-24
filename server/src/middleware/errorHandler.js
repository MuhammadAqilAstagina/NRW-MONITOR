import { apiResponse } from "../utils/formatters.js";
import {
  ValidationError,
  UnauthorizedError,
  ForbiddenError,
  NotFoundError,
  ConflictError,
} from "../utils/errors.js";

function handleError(res, error) {
  if (error instanceof ValidationError)
    return apiResponse(res, {
      success: false,
      error: error.message,
      status: 400,
      details: error.details,
    });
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
    error: error.message || "Internal server error",
    status: 500,
  });
}

export { handleError };
