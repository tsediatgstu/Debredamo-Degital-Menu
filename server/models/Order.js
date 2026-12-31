import mongoose from "mongoose";

const orderItemSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    qty: { type: Number, required: true, min: 1 },
    price: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderCode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    venue: {
      type: String,
      default: "restaurant",
      trim: true,
    },
    venueLabel: {
      type: String,
      default: "Restaurant",
      trim: true,
    },
    tableLabel: {
      type: String,
      default: "Table 01",
      trim: true,
    },
    locationLabel: {
      type: String,
      default: "Table 01",
      trim: true,
    },
    locationType: {
      type: String,
      default: "Restaurant",
      trim: true,
    },
    sourceType: {
      type: String,
      default: "table",
      trim: true,
    },
    items: {
      type: [orderItemSchema],
      default: [],
    },
    totalPrice: {
      type: Number,
      default: 0,
      min: 0,
    },
    note: {
      type: String,
      default: "",
    },
    guestNote: {
      type: String,
      default: "",
    },
    rejectReason: {
      type: String,
      default: "",
    },
    handledBy: {
      type: String,
      default: null,
    },
    status: {
      type: String,
      default: "pending",
      trim: true,
    },
    time: {
      type: String,
      default: "",
    },
  },
  { timestamps: true }
);

export default mongoose.model("Order", orderSchema);