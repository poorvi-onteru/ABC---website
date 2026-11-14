import { Router } from "express";
import Razorpay from "razorpay";
import crypto from "crypto";

export const razorpayRouter = Router();

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID!,
  key_secret: process.env.RAZORPAY_KEY_SECRET!,
});

const BATCH_PRICE = 89 * 100;
const CURRENCY = "USD";

razorpayRouter.post("/create-order", async (req, res) => {
  try {
    const { industry, companySize, title, geography } = req.body;
    if (!industry || !companySize || !title || !geography) {
      return res.status(400).json({ error: "Missing ICP fields" });
    }
    const order = await razorpay.orders.create({
      amount: BATCH_PRICE,
      currency: CURRENCY,
      receipt: `scout_${Date.now()}`,
      notes: { industry, companySize, title, geography },
    });
    res.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: process.env.RAZORPAY_KEY_ID,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not create order" });
  }
});

razorpayRouter.post("/verify-payment", (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
  const expected = crypto
    .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET!)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest("hex");

  const valid =
    razorpay_signature &&
    expected.length === razorpay_signature.length &&
    crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(razorpay_signature));

  if (!valid) return res.status(400).json({ verified: false });
  res.json({ verified: true });
});