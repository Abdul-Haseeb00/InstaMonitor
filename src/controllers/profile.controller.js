import * as profileService from "../services/profile.service.js";
import * as profileRepo from "../repositories/profile.repository.js";
import * as snapshotRepo from "../repositories/snapshot.repository.js";
import * as changeEventRepo from "../repositories/changeEvent.repository.js";
import { z } from "zod";

const createProfileSchema = z.object({
  profileUrl: z.string().url(),
  name: z.string().min(1, "Name is required"),
  team: z.enum(["team1", "team2"]),
});

const updateStatusSchema = z.object({
  status: z.enum(["active", "paused"]),
});

/**
 * POST /api/profiles
 */
async function createProfile(req, res, next) {
  try {
    const { profileUrl, name, team } = createProfileSchema.parse(req.body);
    const profile = await profileService.addProfile(profileUrl, name, team);
    res.status(201).json({ success: true, data: profile });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        message: error.errors[0].message,
      });
    }

    if (error.message.includes("already being monitored")) {
      return res.status(409).json({
        success: false,
        message: error.message,
      });
    }

    if (error.message.includes("Profile is private or not accessible")) {
      return res.status(422).json({
        success: false,
        message: "Profile is private or not accessible",
      });
    }

    if (error.message.includes("Profile not found")) {
      return res.status(404).json({
        success: false,
        message: "Profile not found",
      });
    }

    if (error.message.includes("Restricted profile")) {
      return res.status(422).json({
        success: false,
        message: error.message,
      });
    }

    if (error.message.includes("Could not extract followers count")) {
      return res.status(422).json({
        success: false,
        message: "Unable to fetch Instagram profile data",
      });
    }

    next(error);
  }
}

/**
 * GET /api/profiles
 * Returns all profiles with change deltas (followers, posts, following)
 * computed from the last two snapshots.
 */
async function getAllProfiles(req, res, next) {
  try {
    const profiles = await profileService.getAllProfilesWithChanges();
    res.json({ success: true, data: profiles });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/profiles/:id
 */
async function getProfileById(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    const profile = await profileRepo.findById(id);

    if (!profile) {
      return res.status(404).json({
        success: false,
        message: "Profile not found",
      });
    }

    res.json({ success: true, data: profile });
  } catch (error) {
    next(error);
  }
}

/**
 * DELETE /api/profiles/:id
 */
async function deleteProfile(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    await profileService.deleteProfile(id);
    res.json({ success: true, message: "Profile deleted" });
  } catch (error) {
    if (error.message === "Profile not found") {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }
    next(error);
  }
}

/**
 * POST /api/profiles/:id/refresh
 */
async function refreshProfile(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    const profile = await profileService.refreshProfile(id);
    res.json({ success: true, data: profile });
  } catch (error) {
    if (error.message === "Profile not found") {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }

    if (error.message.includes("Profile is private or not accessible")) {
      return res.status(422).json({
        success: false,
        message: "Profile is private or not accessible",
      });
    }

    if (error.message.includes("Restricted profile")) {
      return res.status(422).json({
        success: false,
        message: error.message,
      });
    }

    if (error.message.includes("Could not extract followers count")) {
      return res.status(422).json({
        success: false,
        message: "Unable to fetch Instagram profile data",
      });
    }

    next(error);
  }
}

/**
 * PATCH /api/profiles/:id/status
 */
async function updateStatus(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    const { status } = updateStatusSchema.parse(req.body);
    const profile = await profileService.updateStatus(id, status);
    res.json({ success: true, data: profile });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        message: error.errors[0].message,
      });
    }

    if (error.message === "Profile not found") {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }

    next(error);
  }
}

/**
 * GET /api/profiles/:id/history
 * Returns chronological snapshot history for charts.
 */
async function getHistory(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);

    // Check profile exists
    const profile = await profileRepo.findById(id);
    if (!profile) {
      return res.status(404).json({
        success: false,
        message: "Profile not found",
      });
    }

    const history = await snapshotRepo.getHistory(id);
    res.json({
      success: true,
      data: {
        profileId: id,
        history,
      },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/profiles/:id/changes
 * Returns profile change events (activity timeline).
 */
async function getChanges(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);

    const profile = await profileRepo.findById(id);
    if (!profile) {
      return res.status(404).json({
        success: false,
        message: "Profile not found",
      });
    }

    const changes = await changeEventRepo.getChangesForProfile(id);
    res.json({
      success: true,
      data: changes,
    });
  } catch (error) {
    next(error);
  }
}

export {
  createProfile,
  getAllProfiles,
  getProfileById,
  deleteProfile,
  refreshProfile,
  updateStatus,
  getHistory,
  getChanges,
};
