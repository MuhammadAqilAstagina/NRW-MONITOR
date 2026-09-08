const express = require('express');
const router = express.Router();
const { apiResponse } = require('../utils/formatters');
const { auth: authService } = require('../services');
const { authenticate } = require('../middleware/auth');
const { ValidationError, UnauthorizedError } = require('../utils/errors');

function handleError(res, error) {
  if (error instanceof ValidationError) return apiResponse(res, { success: false, error: error.message, status: 400, details: error.details });
  if (error instanceof UnauthorizedError) return apiResponse(res, { success: false, error: error.message, status: 401 });
  console.error('Auth route error:', error);
  return apiResponse(res, { success: false, error: error.message || 'Internal server error', status: 500 });
}

router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) throw new ValidationError('username & password required');

    const { user, accessToken, refreshToken, forcePasswordChange } = await authService.login({ username, password }, req);

    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    apiResponse(res, { data: { user, accessToken, forcePasswordChange } });
  } catch (error) {
    handleError(res, error);
  }
});

router.post('/change-password', authenticate, async (req, res) => {
  try {
    const { oldPassword, newPassword } = req.body;
    if (!oldPassword || !newPassword) throw new ValidationError('oldPassword & newPassword required');

    const { user, accessToken, refreshToken } = await authService.changePassword(req.user.id, { oldPassword, newPassword });

    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    apiResponse(res, { data: { user, accessToken } });
  } catch (error) {
    handleError(res, error);
  }
});

router.post('/refresh', async (req, res) => {
  try {
    const refreshToken = req.cookies?.refreshToken || req.body?.refreshToken;
    if (!refreshToken) throw new UnauthorizedError('Refresh token required');

    const { accessToken, refreshToken: newRefreshToken } = await authService.refreshAccessToken(refreshToken);

    res.cookie('refreshToken', newRefreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    apiResponse(res, { data: { accessToken } });
  } catch (error) {
    handleError(res, error);
  }
});

router.post('/logout', async (req, res) => {
  try {
    const refreshToken = req.cookies?.refreshToken || req.body?.refreshToken;
    if (refreshToken) {
      await authService.logout(refreshToken);
    }
    res.clearCookie('refreshToken', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
    });
    apiResponse(res, { data: { message: 'Logged out' } });
  } catch (error) {
    handleError(res, error);
  }
});

router.get('/me', authenticate, async (req, res) => {
  try {
    const user = await authService.getMe(req.user.id);
    apiResponse(res, { data: user });
  } catch (error) {
    handleError(res, error);
  }
});

module.exports = router;
