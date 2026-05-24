import argon2 from "argon2";
import { customAlphabet } from "nanoid";
// @ts-ignore
import jwt from "jsonwebtoken";
// @ts-ignore
import { userModel } from "../../DB/model/user.model.js";
// @ts-ignore
import cloudinary from "../../utils/cloudinary.js";
// @ts-ignore
import { sendEmail } from "../../utils/email.js";
// @ts-ignore
import { redisClient } from "../../utils/redis.js";
// @ts-ignore
import { JWT_SECRET } from "../../config/config.service.js";

// =====================[Signup]
export const signupService = async (req: any) => {
  const { userName, email, password, phone } = req.body;

  const isUserExist = await userModel.findOne({ email });
  if (isUserExist) {
    throw new Error("Email already exists", { cause: 409 });
  }

  const hashedPassword = await argon2.hash(password);

  let profilePic = {};
  if (req.file) {
    const { secure_url, public_id } = await cloudinary.uploader.upload(
      req.file.path,
      { folder: `Saraha/Users/Profiles` },
    );
    profilePic = { secure_url, public_id };
  }

  const nanoid = customAlphabet("1234567890", 6);
  const otp = nanoid();

  const user = await userModel.create({
    userName,
    email,
    password: hashedPassword,
    phone,
    profilePic,
  });

  await redisClient.setEx(`otp:${email}`, 300, otp);
  await redisClient.set(`trials:${email}`, 0);

  const emailHtml = ` <div style="font-family: Arial; text-align: center;">
      <h2>Welcome to Saraha App!</h2>
      <p>Your verification code is:</p>
      <h1 style="color: #007bff;">${otp}</h1>
      <p>Valid for 5 minutes.</p>
    </div> `;

  await sendEmail(email, "Confirm your account", emailHtml);

  return { userId: user._id };
};

// =====================[Verify OTP]
export const verifyOTPService = async (data: { email: string; otp: string }) => {
  const { email, otp } = data;

  const trials = await redisClient.incr(`trials:${email}`);
  if (trials > 3) {
    throw new Error(
      "Too many trials. You are blocked from verifying for a while.",
      { cause: 429 },
    );
  }

  const user = await userModel.findOne({ email });

  if (!user) throw new Error("User not found", { cause: 404 });
  if (user.isVerified) return { message: "Already verified" };

  const storedOtp = await redisClient.get(`otp:${email}`);
  if (!storedOtp || storedOtp !== otp) {
    throw new Error("Invalid are expired OTP", { cause: 400 });
  }

  user.isVerified = true;
  await user.save();
  await redisClient.del(`otp:${email}`);
  await redisClient.del(`trials:${email}`);

  return { message: "Account verified successfully" };
};

// =====================[Login]
export const loginService = async (data: any) => {
  const { email, password } = data;

  const user = await userModel.findOne({ email });
  if (!user) {
    throw new Error("Invalid credentials", { cause: 401 });
  }

  if (user.lockUntil && user.lockUntil > Date.now()) {
    const remainingTime = Math.ceil((user.lockUntil - Date.now()) / 1000 / 60);
    throw new Error(`Your account is temporarily banned.Try again after ${remainingTime}minutes`, { cause: 403 });

  }

  if (!user.isVerified) {
    throw new Error("Please verify your account first", { cause: 401 });

  }

  const isPasswordMatch = await argon2.verify(user.password, password);

  if (!isPasswordMatch) {
    user.loginAttempts += 1;
    if (user.loginAttempts >= 5) {
      user.lockUntil = Date.now() + 5 * 60 * 1000;
      user.loginAttempts = 0;
      await user.save();
      throw new Error("Too many failed attempts. Your account has been banned for 5 minutes.", { cause: 403 });

    }

    await user.save();
    throw new Error("Invalid credentials", { cause: 401 });

  }

  user.loginAttempts = 0;
  user.lockUntil = null;
  await user.save();


  if (user.isTwoStepAuthEnabled) {
    const nanoid = customAlphabet("123456789", 6);
    const stepTwoOtp = nanoid();

    await redisClient.setEx(`2fa:${user.email}`, 300, stepTwoOtp);

    await sendEmail(
      user.email,
      "Login Verification code (2FA)",
      `<h1>Your 2-Step verification code is: ${stepTwoOtp}</h1>`
    );

    return {
      message: "2-Step verification required. Please check your email for the OTP.",
      requires2FA: true,
      email: user.email
    };

  }


  const token = jwt.sign({ id: user._id, email: user.email }, JWT_SECRET, {
    expiresIn: "1h",
  });
  return { token };
};

// =====================[Resend OTP Service]

export const resendOtpService = async (email: string) => {
  const user = await userModel.findOne({ email });
  if (!user) throw new Error("User not found", { cause: 404 });

  const nanoid = customAlphabet("1234567890", 6);
  const newOtp = nanoid();

  await redisClient.setEx(`otp:${email}`, 300, newOtp);
  await redisClient.set(`trials:${email}`, 0);

  await sendEmail(email, "Resend: Confirm your account", `<h1>${newOtp}</h1>`);
  return { message: "New OTP sent to your email" };
};

// =====================[Enable Two Step Auth Service]

export const enableTwoStepAuthService = async (userId: string) => {
  const user = await userModel.findById(userId);
  if (!user) throw new Error("User not found", { cause: 404 });

  const nanoid = customAlphabet("1234567890", 6);
  const otp = nanoid();

  await redisClient.setEx(`enable2fa:${user.email}`, 300, otp);

  await sendEmail(user.email, "Enable 2-Step Verification", `<h1>Your activation code is: ${otp}</h1>`);
  return { message: "Activation OTP sent to your email" };

};

// =====================[Confirm Two Step Auth Service]

export const confirmTwoStepAuthService = async (userId: string, otp: string) => {
  const user = await userModel.findById(userId);
  if (!user) throw new Error("User not found", { cause: 404 });

  const storedOtp = await redisClient.get(`enable2fa:${user.email}`);
  if (!storedOtp || storedOtp !== otp) {
    throw new Error("Invalid or expired OTP code", { cause: 400 });
  }

  user.isTwoStepAuthEnabled = true;
  await user.save();
  await redisClient.del(`enable2fa:${user.email}`);

  return { message: "2-Step verification has been successfully enabled on your account" };

};


// =====================[Login Confirm 2FA Service]

export const loginConfirm2FAService = async (data: { email: string; otp: string }) => {
  const { email, otp } = data;

  const storedOtp = await redisClient.get(`2fa:${email}`);
  if (!storedOtp || storedOtp !== otp) {
    throw new Error("Invalid or expired 2FA OTP code", { cause: 400 });
  }

  const user = await userModel.findOne({ email });
  if (!user) throw new Error("User not found", { cause: 404 });

  await redisClient.del(`2fa:${email}`);

  const token = jwt.sign({ id: user._id, email: user.email }, JWT_SECRET, {
    expiresIn: "1h",
  });

  return { token };
};

// =====================[Update Password Service]

export const updatePasswordService = async (userId: string, data: any) => {
  const { oldPassword, newPassword } = data;

  const user = await userModel.findById(userId);
  if (!user) throw new Error("User not found", { cause: 404 });


  const isMatch = await argon2.verify(user.password, oldPassword);
  if (!isMatch) throw new Error("Old password is incorrect", { cause: 400 });

  user.password = await argon2.hash(newPassword);
  await user.save();
  return { message: "Password updated successfully" };

};


// =====================[Forget Password Request Service - One Time Access Link]

export const forgetPasswordRequestService = async (email: string, protocol: string, host: string) => {
  const user = await userModel.findOne({ email });
  if (!user) throw new Error("In-valid Email Address! 😓", { cause: 404 });

  const secret = (process.env.JWT_SECRET_FORGOT || 'defaultSecret') + user.password;

  const token = jwt.sign(
    { id: user._id, email: user.email }, 
    secret, 
    { expiresIn: '15m' }
  );

  const resetLink = `${protocol}://${host}/auth/reset-password/${user._id}/${token}`;

  await sendEmail({
    to: email,
    subject: "Reset Your Password - Saraha App 🔐",
    html: `
      <div style="font-family: Arial, sans-serif; padding: 20px; border: 1px solid #eee; max-width: 600px;">
        <h2 style="color: #333;">Saraha App - Password Reset</h2>
        <p>You requested to reset your password. Click the button below to proceed:</p>
        <a href="${resetLink}" style="background-color: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block; margin: 15px 0;">Reset Password</a>
        <p style="color: #666; font-size: 12px;">This link is valid for 15 minutes only and can be used strictly **once**.</p>
      </div>
    `
  });

  return { message: "Reset password link sent to your email successfully!" };
};

// =====================[Reset Password Service]
export const resetPasswordService = async (params: any, body: any) => {
  const { id, token } = params;
  const { newPassword } = body;

  const user = await userModel.findById(id);
  if (!user) throw new Error("User not found", { cause: 404 });

  const secret = (process.env.JWT_SECRET_FORGOT || 'defaultSecret') + user.password;

  try {
    jwt.verify(token, secret);
  } catch (error) {
    throw new Error("Invalid or expired reset token! This link might have been already used.", { cause: 400 });
  }

  user.password = await argon2.hash(newPassword);
  user.loginAttempts = 0;
  user.lockUntil = null;
  
  await user.save();

  return { message: "Password has been reset successfully. The link is now deactivated." };
};
