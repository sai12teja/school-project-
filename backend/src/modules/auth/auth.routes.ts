import { Router } from "express";
import * as AuthController from "./auth.controller";
import { validate } from "../../middleware/validate.middleware";
import { authenticate, authorize } from "../../middleware/auth.middleware";
import {
  loginSchema, registerSchema, forgotPasswordSchema, verifyOTPSchema,
  resetPasswordSchema, changePasswordSchema, sendOTPSchema, verifyMobileSchema,
} from "./auth.validation";

const router = Router();

router.post("/register", authenticate, authorize("admin"), validate(registerSchema), AuthController.register);
router.post("/login", validate(loginSchema), AuthController.login);
router.post("/logout", authenticate, AuthController.logout);
router.post("/refresh-token", AuthController.refreshToken);
router.post("/forgot-password", validate(forgotPasswordSchema), AuthController.forgotPassword);
router.post("/verify-otp", validate(verifyOTPSchema), AuthController.verifyOTP);
router.post("/reset-password", validate(resetPasswordSchema), AuthController.resetPassword);
router.put("/change-password", authenticate, validate(changePasswordSchema), AuthController.changePassword);
router.get("/me", authenticate, AuthController.getMe);
router.post("/send-otp", validate(sendOTPSchema), AuthController.sendOTP);
router.post("/verify-mobile", authenticate, validate(verifyMobileSchema), AuthController.verifyMobile);

export default router;
