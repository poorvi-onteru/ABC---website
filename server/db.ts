import mongoose from "mongoose";
import type { InsertUser, User } from "../drizzle/schema";
import { ENV } from "./_core/env";
import { UserModel, toUser } from "./models/User";

let connecting: Promise<typeof mongoose> | null = null;

/**
 * Connects to MongoDB on first use and returns the connection.
 * DATABASE_URL must be a MongoDB connection string, e.g.
 *   mongodb+srv://user:password@cluster0.xxxxx.mongodb.net/closecraft?retryWrites=true&w=majority
 * Returns null when DATABASE_URL is missing or the connection fails, so local
 * tooling can still run without a database.
 */
export async function getDb() {
  const uri = process.env.DATABASE_URL;
  if (!uri) return null;
  if (mongoose.connection.readyState === 1) return mongoose.connection;

  if (!connecting) {
    connecting = mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
  }
  try {
    await connecting;
    return mongoose.connection;
  } catch (error) {
    console.warn("[Database] Failed to connect:", error);
    connecting = null;
    return null;
  }
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    throw new Error("Database is not available");
  }

  try {
    const set: Record<string, unknown> = {};

    for (const field of ["name", "email", "loginMethod"] as const) {
      const value = user[field];
      if (value !== undefined) set[field] = value ?? null;
    }

    if (user.lastSignedIn !== undefined) {
      set.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      set.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      set.role = "admin";
    }

    // A brand-new user gets lastSignedIn from the schema default.
    // For an existing user with nothing else to change, record the sign-in.
    if (Object.keys(set).length === 0) {
      set.lastSignedIn = new Date();
    }

    await UserModel.updateOne({ openId: user.openId }, { $set: set }, { upsert: true });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string): Promise<User | undefined> {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const doc = await UserModel.findOne({ openId }).lean();
  return doc ? toUser(doc) : undefined;
}

// TODO: add feature queries here as your data grows.