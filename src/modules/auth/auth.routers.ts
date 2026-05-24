import { Router } from "express";
// @ts-ignore
import * as authController from "./auth.controller.js";
// @ts-ignore
import { upload } from "../../utils/multer.js";
// @ts-ignore
import { validation } from "../../middleware/validation/validation.middleware.js";
// @ts-ignore
import { signupSchema } from "./auth.validation.js";

const router = Router();

// =====================[ Signup & Login Routes ]
router.post(
  "/signup",
  upload.single("profilePic"),
  validation(signupSchema),
  authController.signup
);

router.post("/verify-otp", authController.verifyOTP);
router.post("/resend-otp", authController.resendOtp);
router.post("/login", authController.login);

// =====================[ 2FA Routes ]
router.patch("/enable-2fa", authController.enableTwoStepAuth);
router.patch("/confirm-2fa", authController.confirmTwoStepAuth); 
router.post("/login-2fa", authController.loginConfirm2FA);

// =====================[ Password Management Routes ]
router.patch("/update-password", authController.updatePassword);
router.post("/forget-password", authController.forgetPasswordRequest);
router.patch("/reset-password/:id/:token", authController.resetPassword);

export default router;