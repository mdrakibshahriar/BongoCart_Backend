const mongoose = require("mongoose");

const orderSchema = mongoose.Schema(
  {
    products: { type: Array, required: true },
    totalAmount: { type: String, required: true },
    paidStatus: { type: Boolean, default: false },
    transactionId: { type: String, required: true },
    email: { type: String, required: true },
    deliveryStatus: { type: String, default: "Processing" },
  },
  { timestamps: true },
);

module.exports = new mongoose.model("Order", orderSchema);
