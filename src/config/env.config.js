import dotenv from "dotenv";

dotenv.config();

const env = {
  port: parseInt(process.env.PORT || "3000", 10),
  db: {
    host: process.env.DB_HOST || "localhost",
    port: parseInt(process.env.DB_PORT || "3306", 10),
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "instagram_monitor",
  },
  apify: {
    token: process.env.APIFY_API_TOKEN,
    actorId: process.env.APIFY_ACTOR_ID,
  },
  monitorConcurrency: parseInt(process.env.MONITOR_CONCURRENCY || "3", 10),
  corsOrigin: process.env.CORS_ORIGIN || "http://localhost:5173",
};

if (!env.apify.token || !env.apify.actorId) {
  console.error("Missing APIFY_API_TOKEN or APIFY_ACTOR_ID in .env");
  process.exit(1);
}

export default env;
