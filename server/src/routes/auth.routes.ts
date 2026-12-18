import express, { type Request, type Response } from "express";
import { apiResponse } from "../utils/formatters.ts";
import { auth as authService } from "../services/index.ts";
import { authenticate, requireRole } from "../middleware/auth.ts";
import { handleError } from "../middleware/errorHandler.ts";
import { ValidationError } from "../utils/errors.ts";

const router = express.Router();

const SESSION_MAX_AGE = 7 * 24 * 60 * 60 * 1000;

function cookieOptions() {
  const secure = process.env.COOKIE_SECURE === "true" || (process.env.COOKIE_SECURE === undefined && process.env.NODE_ENV === "production");
  const sameSite = process.env.COOKIE_SAMESITE || (process.env.NODE_ENV === "production" ? "strict" : "lax");
  return { httpOnly: true, secure, sameSite: sameSite as "lax" | "strict" | "none", path: "/" };
}

function setSessionCookie(res: Response, sessionId: string) {
  res.cookie("sessionId", sessionId, {
    ...cookieOptions(),
    maxAge: SESSION_MAX_AGE,
  });
}

router.post("/login", async (req: Request<Record<string, string>>, res: Response) => {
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

router.post(
  "/change-password",
  authenticate,
  async (req: Request<Record<string, string>>, res: Response) => {
    try {
      const { oldPassword, newPassword } = req.body;
      if (!oldPassword || !newPassword)
        throw new ValidationError("oldPassword & newPassword required");

      const { user, sessionId } = await authService.changePassword(req.user!.id, {
        oldPassword,
        newPassword,
      });
      setSessionCookie(res, sessionId);

      apiResponse(res, { data: { user } });
    } catch (error) {
      handleError(res, error);
    }
  }
);

router.post("/logout", async (req: Request<Record<string, string>>, res: Response) => {
  try {
    const sessionId = req.cookies?.sessionId;
    if (sessionId) {
      await authService.logout(sessionId);
    }
    res.clearCookie("sessionId", cookieOptions());
    apiResponse(res, { data: { message: "Logged out" } });
  } catch (error) {
    handleError(res, error);
  }
});

router.get("/me", authenticate, async (req: Request<Record<string, string>>, res: Response) => {
  try {
    const user = await authService.getMe(req.user!.id);
    apiResponse(res, { data: user });
  } catch (error) {
    handleError(res, error);
  }
});

router.get("/users", authenticate, requireRole("ADMIN"), async (_req: Request, res: Response) => {
  try {
    const users = await authService.getUsers();
    apiResponse(res, { data: users });
  } catch (error) {
    handleError(res, error);
  }
});

router.post(
  "/admin/reset-password",
  authenticate,
  requireRole("ADMIN"),
  async (req: Request<Record<string, string>>, res: Response) => {
    try {
      const { userId, newPassword, forceChange } = req.body;
      if (!userId || !newPassword) throw new ValidationError("userId & newPassword required");

      const result = await authService.adminResetPassword(userId, newPassword, {
        forceChange: forceChange === true,
        currentUserId: req.user!.id,
      });
      if (result.sessionId) setSessionCookie(res, result.sessionId);
      apiResponse(res, { data: result });
    } catch (error) {
      handleError(res, error);
    }
  }
);

export default router;
