import mongoose, { Schema } from "mongoose";
import type { User } from "../../drizzle/schema";

/**
 * Users collection. Replaces the MySQL `users` table.
 * `timestamps: true` maintains createdAt and updatedAt automatically.
 */
const userSchema = new Schema(
  {
    openId: { type: String, required: true, unique: true, maxlength: 64 },
    name: { type: String, default: null },
    email: { type: String, default: null, maxlength: 320 },
    loginMethod: { type: String, default: null, maxlength: 64 },
    role: { type: String, enum: ["user", "admin"], default: "user", required: true },
    lastSignedIn: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

// Reuse the model if it was already registered (tsx watch reloads modules)
export const UserModel = mongoose.models.User ?? mongoose.model("User", userSchema);

/** Converts a database document (from .lean()) into the plain User type the rest of the server uses. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function toUser(doc: any): User {
  return {
    id: String(doc._id),
    openId: String(doc.openId),
    name: doc.name ?? null,
    email: doc.email ?? null,
    loginMethod: doc.loginMethod ?? null,
    role: doc.role,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
    lastSignedIn: doc.lastSignedIn,
  };
}