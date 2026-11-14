import express, { type Express } from "express";
import mongoose, { Schema } from "mongoose";
import { getDb } from "./db";

/** Waitlist emails live in the "waitlists" collection. */
const WaitlistModel =
  mongoose.models.Waitlist ??
  mongoose.model(
    "Waitlist",
    new Schema(
      { email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 320 } },
      { timestamps: true }
    )
  );

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function registerWaitlist(app: Express) {
  app.post("/api/waitlist", express.json({ limit: "2kb" }), async (req, res) => {
    const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    if (!email || email.length > 320 || !EMAIL_RE.test(email)) {
      res.status(400).json({ ok: false, error: "Invalid email" });
      return;
    }

    const db = await getDb();
    if (!db) {
      res.status(503).json({ ok: false, error: "Database unavailable" });
      return;
    }

    try {
      // Upsert: signing up twice with the same email is not an error
      await WaitlistModel.updateOne({ email }, { $setOnInsert: { email } }, { upsert: true });
      res.json({ ok: true });
    } catch (error) {
      console.error("[Waitlist] Failed to save email:", error);
      res.status(500).json({ ok: false, error: "Could not save email" });
    }
  });
}