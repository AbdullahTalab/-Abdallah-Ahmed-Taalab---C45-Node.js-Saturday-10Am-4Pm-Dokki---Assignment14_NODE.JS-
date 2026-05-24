import { Router } from "express";
// @ts-ignore
import * as userController from "./user.controller.js";

const userRouter = Router();

userRouter.get("/:id", userController.getProfile);

export default userRouter;