import * as profileRepo from "../repositories/profile.repository.js";
import * as snapshotRepo from "../repositories/snapshot.repository.js";
import * as changeEventRepo from "../repositories/changeEvent.repository.js";
import * as apifyService from "./apify.service.js";
import { normalizeInstagramUrl } from "../utils/instagram-url.js";
import db from "../config/db.config.js";

/**
 * Add a new profile: validate, fetch from Apify,
 * store in DB with initial snapshot and initial change event.
 */
async function addProfile(rawUrl, name, team) {
  // Validate name and team before doing anything else
  if (!name || typeof name !== "string" || name.trim() === "") {
    throw new Error("Name is required");
  }
  if (!team || !["team1", "team2"].includes(team)) {
    throw new Error("Team must be either 'team1' or 'team2'");
  }

  const { normalizedUrl, username } = normalizeInstagramUrl(rawUrl);

  const existing = await profileRepo.findByProfileUrl(normalizedUrl);
  if (existing) {
    throw new Error("Profile is already being monitored");
  }

  const apifyData = await apifyService.fetchProfileData(username);

  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();

    const profileId = await profileRepo.createProfile({
      name: name.trim(),
      team,
      instagramId: apifyData.instagramId,
      username: apifyData.username,
      fullName: apifyData.fullName,
      profileUrl: normalizedUrl,
      profilePicUrl: apifyData.profilePicUrl,
      profilePicHdUrl: apifyData.profilePicHdUrl,
      bio: apifyData.bio,
      externalUrl: apifyData.externalUrl,
      followersCount: apifyData.followersCount,
      followingCount: apifyData.followingCount,
      postsCount: apifyData.postsCount,
      igtvVideoCount: apifyData.igtvVideoCount,
      totalMediaCount: apifyData.totalMediaCount,
      isProfessionalAccount: apifyData.isProfessionalAccount,
      hasClips: apifyData.hasClips,
      businessCategoryName: apifyData.businessCategoryName,
      scrapedAt: apifyData.scrapedAt,
    });

    await snapshotRepo.createSnapshot({
      profileId,
      instagramId: apifyData.instagramId,
      username: apifyData.username,
      fullName: apifyData.fullName,
      profileUrl: normalizedUrl,
      profilePicUrl: apifyData.profilePicUrl,
      profilePicHdUrl: apifyData.profilePicHdUrl,
      bio: apifyData.bio,
      externalUrl: apifyData.externalUrl,
      followersCount: apifyData.followersCount,
      followingCount: apifyData.followingCount,
      postsCount: apifyData.postsCount,
      igtvVideoCount: apifyData.igtvVideoCount,
      totalMediaCount: apifyData.totalMediaCount,
      isProfessionalAccount: apifyData.isProfessionalAccount,
      hasClips: apifyData.hasClips,
      businessCategoryName: apifyData.businessCategoryName,
      scrapedAt: apifyData.scrapedAt,
    });

    // Create initial change event
    await changeEventRepo.createChangeEvent({
      profileId,
      fieldName: "initial",
      oldValue: null,
      newValue: JSON.stringify({
        followers: apifyData.followersCount,
        posts: apifyData.postsCount,
        following: apifyData.followingCount,
      }),
      changeType: "initial",
    });

    await connection.commit();
    return await profileRepo.findById(profileId);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

/**
 * Refresh a profile immediately.
 * Fetches new data, updates the current profile,
 * creates a new snapshot, and records change events.
 */
async function refreshProfile(profileId) {
  const profile = await profileRepo.findById(profileId);
  if (!profile) {
    throw new Error("Profile not found");
  }

  const apifyData = await apifyService.fetchProfileData(profile.username);

  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();

    // Get previous snapshot for change comparison
    const previousSnapshot = await snapshotRepo.getLatestSnapshot(profileId);

    // Create new snapshot
    await snapshotRepo.createSnapshot({
      profileId: profile.id,
      instagramId: apifyData.instagramId,
      username: apifyData.username,
      fullName: apifyData.fullName,
      profileUrl: profile.profileUrl,
      profilePicUrl: apifyData.profilePicUrl,
      profilePicHdUrl: apifyData.profilePicHdUrl,
      bio: apifyData.bio,
      externalUrl: apifyData.externalUrl,
      followersCount: apifyData.followersCount,
      followingCount: apifyData.followingCount,
      postsCount: apifyData.postsCount,
      igtvVideoCount: apifyData.igtvVideoCount,
      totalMediaCount: apifyData.totalMediaCount,
      isProfessionalAccount: apifyData.isProfessionalAccount,
      hasClips: apifyData.hasClips,
      businessCategoryName: apifyData.businessCategoryName,
      scrapedAt: apifyData.scrapedAt,
    });

    // Update current profile
    await profileRepo.updateProfile(profile.id, {
      instagramId: apifyData.instagramId,
      username: apifyData.username,
      fullName: apifyData.fullName,
      profilePicUrl: apifyData.profilePicUrl,
      profilePicHdUrl: apifyData.profilePicHdUrl,
      bio: apifyData.bio,
      externalUrl: apifyData.externalUrl,
      followersCount: apifyData.followersCount,
      followingCount: apifyData.followingCount,
      postsCount: apifyData.postsCount,
      igtvVideoCount: apifyData.igtvVideoCount,
      totalMediaCount: apifyData.totalMediaCount,
      isProfessionalAccount: apifyData.isProfessionalAccount,
      hasClips: apifyData.hasClips,
      businessCategoryName: apifyData.businessCategoryName,
      lastScrapedAt: apifyData.scrapedAt,
      lastCheckedAt: new Date(),
      nextCheckAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      lastError: null,
      status: "active",
    });

    // Calculate and insert change events
    if (previousSnapshot) {
      const changes = calculateChanges(previousSnapshot, apifyData);
      for (const change of changes) {
        await changeEventRepo.createChangeEvent({
          profileId: profile.id,
          fieldName: change.field,
          oldValue: change.oldValue,
          newValue: change.newValue,
          changeType: change.type,
        });
      }
    } else {
      // This case shouldn't occur in refresh (profile always has at least one snapshot)
      await changeEventRepo.createChangeEvent({
        profileId: profile.id,
        fieldName: "initial",
        oldValue: null,
        newValue: JSON.stringify({
          followers: apifyData.followersCount,
          posts: apifyData.postsCount,
          following: apifyData.followingCount,
        }),
        changeType: "initial",
      });
    }

    await connection.commit();
    return await profileRepo.findById(profileId);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

/**
 * Update profile monitoring status.
 */
async function updateStatus(profileId, newStatus) {
  const profile = await profileRepo.findById(profileId);
  if (!profile) {
    throw new Error("Profile not found");
  }

  if (newStatus === "active") {
    await profileRepo.updateProfile(profileId, {
      status: "active",
      nextCheckAt: new Date(),
      lastError: null,
    });
  } else {
    await profileRepo.updateProfile(profileId, {
      status: newStatus,
    });
  }

  return await profileRepo.findById(profileId);
}

/**
 * Delete a profile and its snapshots.
 */
async function deleteProfile(profileId) {
  const profile = await profileRepo.findById(profileId);
  if (!profile) {
    throw new Error("Profile not found");
  }
  await profileRepo.deleteProfile(profileId);
}

/**
 * Get all profiles with change deltas computed from the last two snapshots.
 */
async function getAllProfilesWithChanges() {
  const profiles = await profileRepo.getAllProfiles();

  for (let profile of profiles) {
    const history = await snapshotRepo.getHistory(profile.id, 2);
    if (history.length >= 2) {
      const prev = history[0];
      const curr = history[1];
      profile.followersChange = curr.followers - prev.followers;
      profile.postsChange = curr.posts - prev.posts;
      profile.followingChange = curr.following - prev.following;
    } else {
      profile.followersChange = 0;
      profile.postsChange = 0;
      profile.followingChange = 0;
    }
  }

  return profiles;
}

/**
 * Compare previous snapshot data with fresh data and return an array of changes.
 */
function calculateChanges(prev, current) {
  const changes = [];
  const numericFields = [
    "followersCount",
    "followingCount",
    "postsCount",
    "igtvVideoCount",
    "totalMediaCount",
  ];
  for (const field of numericFields) {
    const oldVal = Number(prev[field]) || 0;
    const newVal = Number(current[field]) || 0;
    if (oldVal !== newVal) {
      changes.push({
        field,
        oldValue: String(oldVal),
        newValue: String(newVal),
        type: newVal > oldVal ? "increase" : "decrease",
      });
    }
  }

  const textFields = [
    "username",
    "fullName",
    "bio",
    "externalUrl",
    "profilePicUrl",
    "profilePicHdUrl",
    "businessCategoryName",
  ];
  for (const field of textFields) {
    const oldVal = prev[field] ?? null;
    const newVal = current[field] ?? null;
    if (oldVal !== newVal) {
      changes.push({
        field,
        oldValue: oldVal,
        newValue: newVal,
        type: "change",
      });
    }
  }

  if (
    Boolean(prev.isProfessionalAccount) !==
    Boolean(current.isProfessionalAccount)
  ) {
    changes.push({
      field: "isProfessionalAccount",
      oldValue: String(Boolean(prev.isProfessionalAccount)),
      newValue: String(Boolean(current.isProfessionalAccount)),
      type: "change",
    });
  }
  if (Boolean(prev.hasClips) !== Boolean(current.hasClips)) {
    changes.push({
      field: "hasClips",
      oldValue: String(Boolean(prev.hasClips)),
      newValue: String(Boolean(current.hasClips)),
      type: "change",
    });
  }
  return changes;
}

export {
  addProfile,
  refreshProfile,
  updateStatus,
  deleteProfile,
  getAllProfilesWithChanges,
};
