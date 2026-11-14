/**
 * Razorpay backend (Express + TypeScript)
 *
 * Provides the two routes the website already calls:
 *   POST /api/razorpay/create-order     -> creates an order, returns what Checkout needs
 *   POST /api/razorpay/verify-payment   -> verifies the signature after payment
 * Plus a webhook as the reliable source of truth:
 *   POST /api/razorpay/webhook
 *
 * Setup:
 *   npm install razorpay
 *   Put these in your server environment (never in the frontend):
 *     RAZORPAY_KEY_ID=rzp_test_xxxxxxxx
 *     RAZORPAY_KEY_SECRET=xxxxxxxxxxxxxxxx
 *     RAZORPAY_WEBHOOK_SECRET=any-long-random-string   (you choose it, then paste it in the dashboard)
 *
 * Wire it into your existing Express app:
 *   import { registerRazorpay } from "./razorpay";
 *   registerRazorpay(app);          // call this BEFORE app.use(express.json()) is fine,
 *                                   // the webhook route brings its own raw-body parser
 */
import crypto from "crypto";
import express, { type Express, type Request, type Response } from "express";
import Razorpay from "razorpay";

// ---- Pricing lives on the server so a visitor can never change it ----------
// The site shows "$89", so the order is in USD. Amounts are in the smallest
// unit: 89 USD = 8900 cents. (To charge in INR instead, use currency "INR" and
// amount = rupees * 100.)
const PRICE = { currency: "USD", amount: 8900 };

const keyId = process.env.RAZORPAY_KEY_ID ?? "";
const keySecret = process.env.RAZORPAY_KEY_SECRET ?? "";
const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET ?? "";

const razorpay = new Razorpay({ key_id: keyId, key_secret: keySecret });

// Razorpay notes: max 15 keys, each value up to 256 characters
const clip = (v: unknown) => String(v ?? "").slice(0, 250);

function safeEqual(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

export function registerRazorpay(app: Express) {
  if (!keyId || !keySecret) {
    console.warn("[razorpay] RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET are not set");
  }

  // The webhook needs the RAW body to check its signature, so it is registered first
  app.post(
    "/api/razorpay/webhook",
    express.raw({ type: "application/json" }),
    (req: Request, res: Response) => {
      const signature = req.header("x-razorpay-signature") ?? "";
      const expected = crypto.createHmac("sha256", webhookSecret).update(req.body).digest("hex");

      if (!webhookSecret || !safeEqual(signature, expected)) {
        return res.status(400).send("Invalid signature");
      }

      const event = JSON.parse(req.body.toString("utf8"));

      if (event.event === "payment.captured") {
        const payment = event.payload.payment.entity;
        // The ICP the customer typed in is stored in payment.notes.
        // This is where you email yourself the order, save it to a database, etc.
        console.log("[razorpay] PAID", {
          paymentId: payment.id,
          orderId: payment.order_id,
          amount: payment.amount,
          currency: payment.currency,
          email: payment.email,
          notes: payment.notes,
        });
        // TODO: send the order details to your inbox / CRM / database here
      }

      // Always answer 200 quickly, or Razorpay will keep retrying
      res.status(200).send("ok");
    }
  );

  const json = express.json();

  // 1) Create an order
  app.post("/api/razorpay/create-order", json, async (req: Request, res: Response) => {
    try {
      const { industry, companySize, title, geography } = req.body ?? {};
      if (!industry || !companySize || !title || !geography) {
        return res.status(400).json({ error: "Missing ICP fields" });
      }

      const order = await razorpay.orders.create({
        amount: PRICE.amount,
        currency: PRICE.currency,
        receipt: `scout_${Date.now()}`,
        notes: {
          product: "ABC Scout Engine batch",
          industry: clip(industry),
          companySize: clip(companySize),
          title: clip(title),
          geography: clip(geography),
        },
      });

      res.json({
        keyId, // the PUBLIC key id is safe to send; the secret never leaves the server
        orderId: order.id,
        amount: order.amount,
        currency: order.currency,
      });
    } catch (err) {
      console.error("[razorpay] create-order failed", err);
      res.status(500).json({ error: "Could not create order" });
    }
  });

  // 2) Verify the payment signature the browser hands back after checkout
  app.post("/api/razorpay/verify-payment", json, (req: Request, res: Response) => {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body ?? {};
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ verified: false });
    }

    const expected = crypto
      .createHmac("sha256", keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    res.json({ verified: safeEqual(expected, String(razorpay_signature)) });
  });
}
