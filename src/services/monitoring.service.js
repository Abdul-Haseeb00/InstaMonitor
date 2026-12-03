import * as profileRepo from "../repositories/profile.repository.js";
import * as snapshotRepo from "../repositories/snapshot.repository.js";
import * as changeEventRepo from "../repositories/changeEvent.repository.js";
import { fetchProfileData } from "./apify.service.js";
import db from "../config/db.config.js";
import env from "../config/env.config.js";

async function processProfile(profileId) {
  const profile = await profileRepo.findById(profileId);
  if (!profile) return;

  try {
    // 1. Fetch fresh data from Apify
    const freshData = await fetchProfileData(profile.username);

    // 2. Get previous snapshot (if any)
    const previousSnapshot = await snapshotRepo.getLatestSnapshot(profileId);

    // 3. Begin transaction
    const connection = await db.getConnection();
    await connection.beginTransaction();
    try {
      // 4. Create new snapshot
      const snapshotData = {
        profileId: profile.id,
        ...freshData,
        scrapedAt: freshData.scrapedAt,
      };
      await snapshotRepo.createSnapshot(snapshotData, connection);

      // 5. Update current profile
      await profileRepo.updateProfile(
        profile.id,
        {
          instagramId: freshData.instagramId,
          username: freshData.username,
          fullName: freshData.fullName,
          profileUrl: freshData.profileUrl,
          profilePicUrl: freshData.profilePicUrl,
          profilePicHdUrl: freshData.profilePicHdUrl,
          bio: freshData.bio,
          externalUrl: freshData.externalUrl,
          followersCount: freshData.followersCount,
          followingCount: freshData.followingCount,
          postsCount: freshData.postsCount,
          igtvVideoCount: freshData.igtvVideoCount,
          totalMediaCount: freshData.totalMediaCount,
          isProfessionalAccount: freshData.isProfessionalAccount,
          hasClips: freshData.hasClips,
          businessCategoryName: freshData.businessCategoryName,
          lastScrapedAt: freshData.scrapedAt,
          lastCheckedAt: new Date(),
          nextCheckAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
          lastError: null,
          status: "active",
        },
        connection,
      );

      // 6. Calculate changes and create events
      if (previousSnapshot) {
        const changes = calculateChanges(previousSnapshot, freshData);
        for (const change of changes) {
          await changeEventRepo.createChangeEvent(
            {
              profileId: profile.id,
              fieldName: change.field,
              oldValue: change.oldValue,
              newValue: change.newValue,
              changeType: change.type,
            },
            connection,
          );
        }
      } else {
        // First snapshot – record initial metrics
        await changeEventRepo.createChangeEvent(
          {
            profileId: profile.id,
            fieldName: "initial",
            oldValue: null,
            newValue: JSON.stringify({
              followers: freshData.followersCount,
              posts: freshData.postsCount,
              following: freshData.followingCount,
            }),
            changeType: "initial",
          },
          connection,
        );
      }

      await connection.commit();
    } catch (txError) {
      await connection.rollback();
      throw txError;
    } finally {
      connection.release();
    }
  } catch (error) {
    // All attempts failed; keep existing data, mark error
    await profileRepo.updateProfile(profile.id, {
      lastError: error.message,
      status: "error",
      nextCheckAt: new Date(Date.now() + 60 * 60 * 1000), // retry in 1 hour
    });
  }
}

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
        field: field,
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
        field: field,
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

async function checkDueProfiles() {
  const dueProfiles = await profileRepo.getDueProfiles(50);
  if (dueProfiles.length === 0) return;

  const concurrency = env.monitorConcurrency || 3;
  const queue = [...dueProfiles];
  async function worker() {
    while (queue.length) {
      const profile = queue.shift();
      await processProfile(profile.id);
    }
  }
  const workers = Array.from(
    { length: Math.min(concurrency, queue.length) },
    () => worker(),
  );
  await Promise.all(workers);
}

export { checkDueProfiles, processProfile };
