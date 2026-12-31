import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
  {
    notifCode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    orderId: {
      type: String,
      default: null,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    message: {
      type: String,
      default: "",
    },
    targets: {
      type: [String],
      default: ["Admin", "Waiter", "Kitchen"],
    },
    read: {
      type: Boolean,
      default: false,
    },
    time: {
      type: String,
      default: "",
    },
  },
  { timestamps: true }
);

export default mongoose.model("Notification", notificationSchema);