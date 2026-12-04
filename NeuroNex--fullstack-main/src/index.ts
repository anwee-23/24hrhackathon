import path from "node:path";
import fs from "node:fs";
import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import dotenv from "dotenv";

import connectDB from "./lib/db.js";
import authRoutes from "./routes/auth.route.js";
import reportRoutes from "./routes/report.route.js";
import adminRoutes from "./routes/admin.route.js";

dotenv.config();

const startServer = async () => {
  // Initiate MongoDB connection in the background so port 3000 binds immediately
  void connectDB();

  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: "10mb" }));
  app.use(cookieParser());

  if (process.env.CLIENT_URL) {
    app.use(cors({ origin: process.env.CLIENT_URL, credentials: true }));
  }

  // API routes
  app.use("/api/auth", authRoutes);
  app.use("/api/reports", reportRoutes);
  app.use("/api/admin", adminRoutes);

  // Serve generated images directly under /src/assets/images
  const assetsDir = path.resolve(process.cwd(), "src/assets");
  if (fs.existsSync(assetsDir)) {
    app.use("/src/assets", express.static(assetsDir));
  }

  const distClientDir = path.resolve(process.cwd(), "dist/client");
  const isProd =
    process.env.NODE_ENV === "production" && fs.existsSync(distClientDir);

  if (isProd) {
    app.use(express.static(distClientDir));
    app.get("/{*splat}", (_req, res) => {
      res.sendFile(path.join(distClientDir, "index.html"));
    });
  } else {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`PraniSeva Odisha server running on http://0.0.0.0:${PORT}`);
  });
};

startServer();