import { Request, Response, NextFunction } from 'express';
// @ts-ignore
import { userModel } from "../../DB/model/user.model.js";

// =====================[getProfile]
export const getProfile = async (req: any, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;

    const user = await userModel.findById(id).select("-password");

    if (!user) {
      return next(new Error("User not found! ❌", { cause: 404 }));
    }

    return res.status(200).json({
      success: true,
      message: "Profile retrieved successfully 👤",
      user
    });
  } catch (error: any) {
    return next(new Error(error.message, { cause: 500 }));
  }
};