const { auth: authService } = require('../services');
const { UnauthorizedError, ForbiddenError } = require('../utils/errors');
const { apiResponse } = require('../utils/formatters');

function requireSimulatorAuth(req, res, next) {
  const apiKey = req.headers['x-api-key'];
  const validKey = process.env.SIMULATOR_API_KEY;

  if (!apiKey || apiKey !== validKey) {
    return apiResponse(res, { success: false, error: 'Invalid API Key', status: 401 });
  }
  next();
}

async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedError('Authorization header missing or invalid');
    }

    const token = authHeader.split(' ')[1];
    const payload = authService.verifyAccessToken(token);

    const user = await authService.getMe(payload.sub);
    if (!user || !user.isActive) {
      throw new UnauthorizedError('User not found or inactive');
    }

    req.user = { id: user.id, username: user.username, role: user.role, name: user.name };
    next();
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return apiResponse(res, { success: false, error: error.message, status: 401 });
    }
    return apiResponse(res, { success: false, error: 'Authentication failed', status: 401 });
  }
}

async function optionalAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next();
  }

  try {
    const token = authHeader.split(' ')[1];
    const payload = authService.verifyAccessToken(token);
    const user = await authService.getMe(payload.sub);
    if (user && user.isActive) {
      req.user = { id: user.id, username: user.username, role: user.role, name: user.name };
    }
  } catch (error) {
    // Ignore errors for optional auth
  }
  next();
}

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return apiResponse(res, { success: false, error: 'Authentication required', status: 401 });
    }
    if (!authService.hasRole(req.user.role, ...allowedRoles)) {
      return apiResponse(res, { success: false, error: 'Insufficient permissions', status: 403 });
    }
    next();
  };
}

module.exports = { authenticate, optionalAuth, requireRole, requireSimulatorAuth };