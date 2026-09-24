import * as authService from "../services/auth.service.js";
import { UnauthorizedError, ForbiddenError } from "../utils/errors.js";
import { apiResponse } from "../utils/formatters.js";

async function authenticate(req, res, next) {
  try {
    const sessionId = req.cookies?.sessionId;
    if (!sessionId) throw new UnauthorizedError("Authentication required");
    const session = await authService.validateSession(sessionId);
    req.user = {
      id: session.user.id,
      username: session.user.username,
      role: session.user.role,
      name: session.user.name,
    };
    next();
  } catch (error) {
    if (error instanceof UnauthorizedError)
      return apiResponse(res, { success: false, error: error.message, status: 401 });
    if (error instanceof ForbiddenError)
      return apiResponse(res, { success: false, error: error.message, status: 403 });
    return apiResponse(res, { success: false, error: "Authentication failed", status: 401 });
  }
}

async function optionalAuth(req, res, next) {
  const sessionId = req.cookies?.sessionId;
  if (!sessionId) return next();
  try {
    const session = await authService.validateSession(sessionId);
    req.user = {
      id: session.user.id,
      username: session.user.username,
      role: session.user.role,
      name: session.user.name,
    };
  } catch {
    /* Ignore errors for optional auth */
  }
  next();
}

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    try {
      if (!req.user) throw new UnauthorizedError("Authentication required");
      if (!authService.hasRole(req.user.role, ...allowedRoles))
        throw new ForbiddenError("Insufficient permissions");
      next();
    } catch (error) {
      if (error instanceof UnauthorizedError)
        return apiResponse(res, { success: false, error: error.message, status: 401 });
      if (error instanceof ForbiddenError)
        return apiResponse(res, { success: false, error: error.message, status: 403 });
      next(error);
    }
  };
}

function getActorId(req) {
  return req.user?.id || "ANONYMOUS";
}

export { authenticate, optionalAuth, requireRole, getActorId };
