interface ErrorDetails {
  [key: string]: unknown;
}

class AppError extends Error {
  statusCode: number;
  code: string;
  details: ErrorDetails | null;
  isOperational: boolean;

  constructor(
    message: string,
    statusCode = 500,
    code = "INTERNAL_ERROR",
    details: ErrorDetails | null = null
  ) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

class NotFoundError extends AppError {
  constructor(resource = "Resource", id: number | string | null = null) {
    const idSuffix = id ? ` (id: ${id})` : "";
    super(`${resource} not found${idSuffix}`, 404, "NOT_FOUND", { resource, id });
  }
}

class ValidationError extends AppError {
  constructor(message: string, details: ErrorDetails | null = null) {
    super(message, 400, "VALIDATION_ERROR", details);
  }
}

class UnauthorizedError extends AppError {
  constructor(message = "Unauthorized") {
    super(message, 401, "UNAUTHORIZED");
  }
}

class ForbiddenError extends AppError {
  constructor(message = "Forbidden") {
    super(message, 403, "FORBIDDEN");
  }
}

class ConflictError extends AppError {
  constructor(message: string, details: ErrorDetails | null = null) {
    super(message, 409, "CONFLICT", details);
  }
}

export {
  AppError,
  NotFoundError,
  ValidationError,
  UnauthorizedError,
  ForbiddenError,
  ConflictError,
};
