import apifyClient from "../config/apify.config.js";
import env from "../config/env.config.js";

async function fetchProfileData(username) {
  const run = await apifyClient.actor(env.apify.actorId).call({
    usernames: [username],
  });

  const { items } = await apifyClient.dataset(run.defaultDatasetId).listItems();

  if (!items || items.length === 0) {
    throw new Error("Profile not found or is private");
  }

  const raw = items[0];

  if (raw.isRestrictedProfile || raw.private || raw.isPrivate) {
    throw new Error("Profile is restricted or private");
  }

  return normalizeApifyResponse(raw);
}

function normalizeApifyResponse(raw) {
  // Basic validity checks
  if (!raw || typeof raw !== "object") {
    throw new Error("Invalid Apify response");
  }

  const username = raw.username;
  if (!username || typeof username !== "string" || username.trim() === "") {
    throw new Error("Username missing or invalid in Apify response");
  }

  // Check followersCount is present and numeric
  if (raw.followersCount === undefined || raw.followersCount === null) {
    throw new Error("Followers count missing in Apify response");
  }
  const followersCount = Number(raw.followersCount);
  if (!Number.isFinite(followersCount)) {
    throw new Error("Followers count is not a valid number");
  }

  // Additional check: if all numeric fields are zero and no profile picture or full name,
  // the scraper likely returned an empty/default object.
  const postsCount = Number(raw.postsCount ?? 0);
  const followingCount = Number(raw.followsCount ?? 0);
  const igtvVideoCount = Number(raw.igtvVideoCount ?? 0);
  const totalMediaCount = Number(raw.totalMediaCount ?? 0);
  const profilePicUrl = raw.profilePicUrl || raw.profilePicUrlHD || null;
  const fullName = raw.fullName || null;

  if (
    followersCount === 0 &&
    postsCount === 0 &&
    followingCount === 0 &&
    igtvVideoCount === 0 &&
    totalMediaCount === 0 &&
    !profilePicUrl &&
    !fullName
  ) {
    throw new Error("Apify returned empty or invalid profile data");
  }

  return {
    instagramId: raw.igId || raw.id || null,
    username,
    fullName,
    profileUrl: raw.url || raw.inputUrl,
    profilePicUrl: raw.profilePicUrl || null,
    profilePicHdUrl: raw.profilePicUrlHD || null,
    bio: raw.biography || raw.bio || null,
    externalUrl: raw.externalUrl || raw.bioLinks?.[0]?.url || null,
    followersCount,
    followingCount,
    postsCount,
    igtvVideoCount,
    totalMediaCount,
    isProfessionalAccount: Boolean(raw.isProfessionalAccount),
    hasClips: Boolean(raw.hasClips),
    businessCategoryName: raw.businessCategoryName || null,
    scrapedAt: raw.scrapedAt ? new Date(raw.scrapedAt) : new Date(),
  };
}

export { fetchProfileData, normalizeApifyResponse };
