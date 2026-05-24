import { Router } from "express";
// @ts-ignore
import * as messageService from "./message.service.js";
// @ts-ignore
import { isAuth } from "../../middleware/auth.middleware.js";

const router = Router();

router.post("/:receiverId", messageService.sendMessage);

router.get("/", isAuth, messageService.getMessages);
router.delete("/:messageId", isAuth, messageService.deleteMessage);

export default router;