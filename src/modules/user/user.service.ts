import fs from "fs";
import path from "path";
// @ts-ignore
import { userModel } from "../../DB/model/index.js";
// @ts-ignore
import { redisClient } from "../../utils/redis.js";



interface MulterFile {
  path: string;
  [key: string]: any;
}




export const profile = async (id: string) => {
  await redisClient.incr(`visits:${id}`);

  const user = await userModel
    .findById(id)
    .select("-password -otpCode -otpExpireTime");

  if (!user) {
    const error = new Error("User not found! ❌") as any;
    error.cause = { status: 404 };
    throw error;
  }

  return user;
};





export const uploadCoverService = async (userId: string, files: MulterFile[]) => {
  const user = await userModel.findById(userId);
  const existingCovers = user.coverImages?.length || 0;
  const newCovers = files?.length || 0;

  if (existingCovers + newCovers > 2) {
    throw new Error("Total cover images cannot exceed 2", { cause: 400 });
  }

  const paths = files.map((file) => file.path);
  return await userModel.findByIdAndUpdate(
    userId,
    { $push: { coverImages: { $each: paths } } },
    { new: true },
  );
};





export const updateProfilePicService = async (userId: string, filePath: string) => {
  const user = await userModel.findById(userId);
  if (!user) throw new Error("User not found", { cause: 404 });

  if (user.profilePic?.secure_url) {
    return await userModel.findByIdAndUpdate(
      userId,
      {
        $push: { gallery: user.profilePic },
        profilePic: { secure_url: filePath },
      },
      { new: true },
    );
  }

  return await userModel.findByIdAndUpdate(
    userId,
    {
      profilePic: {
        secure_url: filePath
      }
    },
    { new: true },
  );
};






export const deleteProfilePicService = async (userId: string) => {

  const user = await userModel.findById(userId);
  
  if (!user.profilePic?.secure_url) {
    throw new Error("No profile image found to delete", { cause: 404 });
  }
  
  if (!user.profilePic?.secure_url) {
    throw new Error("No profile image found to delete", { cause: 400 });
  }

  const fullPath = path.resolve(user.profilePic.secure_url);
  if (fs.existsSync(fullPath)) {
    fs.unlinkSync(fullPath);
  }

  user.profilePic = undefined;
  await user.save();

  return { message: "Image deleted successfully from disk and database" };

};




export const getVisitStatsService = async (role: string, targetUserId: string) => {
  if (role !== "Admin") {
    throw new Error("Unauthorized! Admin only.", { cause: 403 });
  }

  const count = await redisClient.get(`visits:${targetUserId}`);
  return { totalVisits: count || 0 };

};
