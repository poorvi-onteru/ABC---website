/**
 * Plain TypeScript types shared across the server.
 *
 * This file used to hold the MySQL (Drizzle) table definitions. The database is
 * now MongoDB (see server/models/User.ts). It stays at this path so every
 * existing `import ... from "../drizzle/schema"` keeps working. Once everything
 * compiles you can move it (for example to shared/types.ts) and delete the
 * drizzle/ folder.
 */

export type UserRole = "user" | "admin";

export interface User {
  /** MongoDB ObjectId as a hex string (it was an auto-incrementing number in MySQL). */
  id: string;
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: string;
  name: string | null;
  email: string | null;
  loginMethod: string | null;
  role: UserRole;
  createdAt: Date;
  updatedAt: Date;
  lastSignedIn: Date;
}

export type InsertUser = Partial<Omit<User, "id" | "createdAt" | "updatedAt">> & {
  openId: string;
};