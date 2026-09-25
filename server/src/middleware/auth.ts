import type { NextFunction, Request, Response } from "express";
import * as authService from "../services/auth.service.ts";
import { UnauthorizedError, ForbiddenError } from "../utils/errors.ts";
import { apiResponse } from "../utils/formatters.ts";
import type { ActorId } from "../types/index.ts";

async function authenticate(req: Request, res: Response, next: NextFunction) {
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

async function optionalAuth(req: Request, _res: Response, next: NextFunction) {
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

function requireRole(...allowedRoles: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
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

function getActorId(req: Request): ActorId {
  return req.user?.id || "ANONYMOUS";
}

export { authenticate, optionalAuth, requireRole, getActorId };
