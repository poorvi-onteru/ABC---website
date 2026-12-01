import "dotenv/config";
import express from "express";
import { createServer } from "http";
import path from "path";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { registerOAuthRoutes } from "./oauth";
import { publicPlatformScript } from "./publicConfig";
import { appRouter } from "../routers";
import { createContext } from "./context";
import { serveStatic, setupVite } from "./vite";
import { razorpayRouter } from "../razorpay";
import { registerWaitlist } from "../waitlist";

export async function startServer() {
  const app = express();
  const server = createServer(app);

  // Waitlist route (has its own small JSON parser)
  registerWaitlist(app);

  // Configure body parser with larger size limit for file uploads
  app.use(express.json({ limit: "50mb" }));
  app.use("/api/razorpay", razorpayRouter);
  app.use(express.urlencoded({ limit: "50mb", extended: true }));
  app.get("/api/health", (_req, res) => res.json({ status: "ok" }));
  app.get("/brand/abc-stamp-navy-transparent.png", (_req, res) => {
    res.sendFile(path.join(process.cwd(), "client", "public", "brand", "abc-stamp-navy-transparent.png"));
  });
  app.get("/brand/caustic-navy-white.jpg", (_req, res) => {
    res.sendFile(path.join(process.cwd(), "client", "public", "brand", "caustic-navy-white.jpg"));
  });
  app.get("/favicon.svg", (_req, res) => {
    res.sendFile(path.join(process.cwd(), "public", "favicon.svg"));
  });
  app.get("/brand/abc-icon-simple-navy-transparent.png", (_req, res) => {
    res.sendFile(path.join(process.cwd(), "client", "public", "brand", "abc-icon-simple-navy-transparent.png"));
  });
  app.get("/caustic-pool-background.jpg", (_req, res) => {
    res.sendFile(path.join(process.cwd(), "public", "caustic-pool-background.jpg"));
  });
  app.get("/manus-routes.json", (_req, res) => {
    res.sendFile(path.join(process.cwd(), "public", "manus-routes.json"));
  });
  app.get("/api/platform/config.js", (_req, res) => {
    res.set("Cache-Control", "no-store").type("application/javascript").send(publicPlatformScript());
  });
  registerOAuthRoutes(app);
  // tRPC API
  app.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext,
    })
  );
  // development mode uses Vite, production mode uses static files
  if (process.env.VERCEL) return app;
  if (process.env.NODE_ENV === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  const port = Number(process.env.PORT || "3000");
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid PORT");
  server.on("error", error => { console.error("Server failed:", error.message); process.exit(1); });
  server.listen(port, "0.0.0.0", () => console.log(`Server listening on port ${port}`));
}

if (!process.env.VERCEL) {
  startServer().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}