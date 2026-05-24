import { Request, Response, NextFunction } from "express";
// @ts-ignore
import { messageModel } from "../../DB/model/message.model.js"; // 🎯 التعديل هنا: يقرأ من ملف الموديل بتاعه مباشرة
// @ts-ignore
import { userModel } from "../../DB/model/user.model.js";

// =====================[ Send Message ]
export const sendMessage = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { content, receiverId } = req.body;

        if (!content || !content.trim()) {
            return next(new Error("Message content cannot be empty", { cause: 400 }));
        }

        const receiver = await userModel.findById(receiverId);
        if (!receiver) {
            return next(new Error("Receiver user not found! ❌", { cause: 404 }));
        }

        // استخدام الـ as any لضمان عدم اعتراض الـ TS على حقول الـ Schema
        const messageData = await (messageModel as any).create({
            message: content, 
            content: content,
            receiverId
        });

        return res.status(201).json({
            success: true,
            message: "Message sent anonymously successfully 📝",
            messageData
        });
    } catch (error: any) {
        return next(new Error(error.message, { cause: 500 }));
    }
};

// =====================[ Get Messages ]
export const getMessages = async (req: any, res: Response, next: NextFunction) => {
    try {
        const userId = req.user._id;
        
        // جلب الرسائل وترتيبها تنازلياً من الأحدث للأقدم
        const messages = await (messageModel as any).find({ receiverId: userId }).sort({ createdAt: -1 });

        return res.status(200).json({
          success: true,
          message: "Messages retrieved successfully 📥",
          messages: messages
        });
    } catch (error: any) {
        return next(new Error(error.message, { cause: 500 }));
    }
};

// =====================[ Delete Message ]
export const deleteMessage = async (req: any, res: Response, next: NextFunction) => {
    try {
        const { messageId } = req.params;
        const userId = req.user._id;

        const message = await (messageModel as any).findOne({ _id: messageId, receiverId: userId });

        if (!message) {
            return next(new Error("Message not found or unauthorized to delete this message! ❌", { cause: 404 }));
        }

        await (messageModel as any).deleteOne({ _id: messageId });

        return res.status(200).json({
            success: true,
            message: "Message deleted successfully 🗑️"
        });

    } catch (error: any) {
        return next(new Error(error.message, { cause: 500 }));
    }
};