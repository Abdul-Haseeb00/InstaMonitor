import cron from "node-cron";
import * as monitoringService from "../services/monitoring.service.js";

function startScheduler() {
  // Run every minute
  cron.schedule("* * * * *", async () => {
    console.log("Running monitoring scheduler tick");

    try {
      await monitoringService.checkDueProfiles();
    } catch (error) {
      console.error("Scheduler tick failed:", error);
    }
  });

  console.log("Monitoring scheduler started (every minute)");
}

export { startScheduler };
