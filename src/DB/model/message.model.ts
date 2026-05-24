import { Schema, model } from "mongoose";

const messageSchema = new Schema(
  {
    message: {
      type: String,
      required: [true, "Message content is required"],
      trim: true,
    },
    receiverId: {
      type: Schema.Types.ObjectId,
      ref: "User", 
      required: [true, "Receiver ID is required"],
    },
  },
  {
    timestamps: true, 
  }
);

export const messageModel = model("Message", messageSchema);