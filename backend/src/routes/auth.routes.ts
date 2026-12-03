import { Router } from "express";
import { asyncHandler } from "../middlewares/asyncHandler";
import { authMiddleware } from "../middlewares/auth.middleware";
import * as authController from "../controllers/auth.controller";

const router = Router();

router.post("/login", asyncHandler(authController.postLogin));
router.post(
  "/forgot-password",
  asyncHandler(authController.postForgotPassword)
);
router.post("/reset-password", asyncHandler(authController.postResetPassword));
router.post(
  "/change-password",
  authMiddleware,
  asyncHandler(authController.postChangePassword)
);
router.get("/me", authMiddleware, asyncHandler(authController.getMe));

export { router as authRoutes };
