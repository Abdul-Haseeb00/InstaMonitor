import express from "express";
import cors from "cors";
import helmet from "helmet";

import env from "./src/config/env.config.js";
import errorHandler from "./src/middleware/error.middleware.js";
import notFoundHandler from "./src/middleware/not-found.middleware.js";

import profileRoutes from "./src/routes/profile.routes.js";
import dashboardRoutes from "./src/routes/dashboard.routes.js";

import { startScheduler } from "./src/jobs/profile-monitor.job.js";

const app = express();

// Security middleware
app.use(helmet());
app.use(cors({ origin: env.corsOrigin }));
app.use(express.json());

// Routes
app.use("/api/profiles", profileRoutes);
app.use("/api/dashboard", dashboardRoutes);

// Health check
app.get("/health", (req, res) => {
  res.json({
    status: "ok",
  });
});

// 404 and error handling
app.use(notFoundHandler);
app.use(errorHandler);

// Start server
const PORT = env.port;

app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
  startScheduler();
});

export default app;
