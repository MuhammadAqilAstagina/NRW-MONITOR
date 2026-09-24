import express from "express";
import { apiResponse } from "../utils/formatters.js";
import { auth as authService } from "../services/index.js";
import { authenticate, requireRole } from "../middleware/auth.js";
import { handleError } from "../middleware/errorHandler.js";
import { ValidationError } from "../utils/errors.js";

const router = express.Router();

const SESSION_MAX_AGE = 7 * 24 * 60 * 60 * 1000;

function setSessionCookie(res, sessionId) {
  res.cookie("sessionId", sessionId, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "strict" : "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

router.post("/login", async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) throw new ValidationError("username & password required");

    const { user, sessionId, forcePasswordChange } = await authService.login(
      { username, password },
      req
    );
    setSessionCookie(res, sessionId);

    apiResponse(res, { data: { user, forcePasswordChange } });
  } catch (error) {
    handleError(res, error);
  }
});

router.post("/change-password", authenticate, async (req, res) => {
  try {
    const { oldPassword, newPassword } = req.body;
    if (!oldPassword || !newPassword)
      throw new ValidationError("oldPassword & newPassword required");

    const { user, sessionId } = await authService.changePassword(req.user.id, {
      oldPassword,
      newPassword,
    });
    setSessionCookie(res, sessionId);

    apiResponse(res, { data: { user } });
  } catch (error) {
    handleError(res, error);
  }
});

router.post("/logout", async (req, res) => {
  try {
    const sessionId = req.cookies?.sessionId;
    if (sessionId) {
      await authService.logout(sessionId);
    }
    res.clearCookie("sessionId", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.NODE_ENV === "production" ? "strict" : "lax",
      path: "/",
    });
    apiResponse(res, { data: { message: "Logged out" } });
  } catch (error) {
    handleError(res, error);
  }
});

router.get("/me", authenticate, async (req, res) => {
  try {
    const user = await authService.getMe(req.user.id);
    apiResponse(res, { data: user });
  } catch (error) {
    handleError(res, error);
  }
});

router.post("/admin/reset-password", authenticate, requireRole("ADMIN"), async (req, res) => {
  try {
    const { userId, newPassword } = req.body;
    if (!userId || !newPassword) throw new ValidationError("userId & newPassword required");

    const result = await authService.adminResetPassword(userId, newPassword);
    apiResponse(res, { data: result });
  } catch (error) {
    handleError(res, error);
  }
});

export default router;
