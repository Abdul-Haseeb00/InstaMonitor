import express from "express";
import * as profileController from "../controllers/profile.controller.js";

const router = express.Router();

router.post("/", profileController.createProfile);
router.get("/", profileController.getAllProfiles);
router.get("/:id", profileController.getProfileById);
router.delete("/:id", profileController.deleteProfile);
router.post("/:id/refresh", profileController.refreshProfile);
router.patch("/:id/status", profileController.updateStatus);
router.get("/:id/history", profileController.getHistory);
router.get("/:id/changes", profileController.getChanges); // <-- add this

export default router;
