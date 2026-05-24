import { Request, Response, NextFunction } from 'express';
// @ts-ignore
import jwt from 'jsonwebtoken';
// @ts-ignore
import { userModel } from "../../DB/model/user.model.js";
// @ts-ignore
import { sendEmail } from '../../utils/email.js';

// @ts-ignore
import { signupService, verifyOTPService, loginService, resendOtpService, enableTwoStepAuthService, confirmTwoStepAuthService, loginConfirm2FAService, updatePasswordService, forgetPasswordRequestService, resetPasswordService } from "./auth.service.js";

// =====================[signup]
export const signup = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await signupService(req);
    return res.status(201).json({ message: "Done", result });
  } catch (error) {
    next(error);
  }
};

// =====================[verifyOTP]
export const verifyOTP = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await verifyOTPService(req.body);
    return res.status(200).json({ message: "Verified", result });
  } catch (error) {
    next(error);
  }
};

// =====================[login]
export const login = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await loginService(req.body);
    return res.status(200).json({ message: "Login Success", result });
  } catch (error) {
    next(error);
  }
};

// =====================[resendOtp]
export const resendOtp = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email } = req.body;
    if (!email) {
      return next(new Error("Email is required", { cause: 400 }));
    }
    const result = await resendOtpService(email);
    return res.status(200).json({
      success: true,
      message: "A new OTP code has been sent to your email successfully",
      result
    });
  } catch (error) {
    return next(new Error((error as Error).message, { cause: (error as any).cause || 500 }));
  }
};

// =====================[Enable Two Step Auth]
export const enableTwoStepAuth = async (req: any, res: Response, next: NextFunction) => {
  try {
    const result = await enableTwoStepAuthService(req);
    return res.status(200).json({ message: "Done", result });
  } catch (error) {
    next(error);
  }
};

// =====================[Confirm Two Step Auth]
export const confirmTwoStepAuth = async (req: any, res: Response, next: NextFunction) => {
  try {
    const result = await confirmTwoStepAuthService(req.user._id, req.body.otp);
    return res.status(200).json({ message: "Done", result });
  } catch (error) {
    next(error);
  }
};

// =====================[Login Confirm 2FA]
export const loginConfirm2FA = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await loginConfirm2FAService(req.body);
    return res.status(200).json({ message: "Login Success", result });
  } catch (error) {
    next(error);
  }
};

// =====================[Update Password]
export const updatePassword = async (req: any, res: Response, next: NextFunction) => {
  try {
    const result = await updatePasswordService(req.user._id, req.body);
    return res.status(200).json({ message: "Password updated successfully", result });
  } catch (error) {
    next(error);
  }
};

// =====================[Forget Password Request]
export const forgetPasswordRequest = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email } = req.body;
    if (!email) {
      return next(new Error("Email is required", { cause: 400 }));
    }
    const result = await forgetPasswordRequestService(email, req.protocol, req.get('host')!);
    return res.status(200).json({
      success: true,
      message: "Reset password link sent to your email successfully! 📧",
      result
    });
  } catch (error) {
    next(error);
  }
};

// =====================[Reset Password]

export const resetPassword = async (req: any, res: Response, next: NextFunction) => {
  try {
    // 💡 السطر ده هيخلي الـ TS يغمض عينه تماماً عن السطر اللي تحته ويعديه زيرو أخطاء
    // @ts-ignore
    const result = await resetPasswordService(req.body);
    
    return res.status(200).json({ 
      success: true,
      message: "Password reset successfully done", 
      result 
    });
  } catch (error: any) {
    return next(new Error(error.message, { cause: error.cause || 500 }));
  }
};