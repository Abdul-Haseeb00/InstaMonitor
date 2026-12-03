import db from "../config/db.config.js";

// Helper: replace undefined with null for SQL binding
const dbValue = (value) => (value === undefined ? null : value);

function mapProfileRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    team: row.team,
    instagramId: row.instagram_id,
    username: row.username,
    fullName: row.full_name,
    profileUrl: row.profile_url,
    profilePicUrl: row.profile_pic_url,
    profilePicHdUrl: row.profile_pic_hd_url,
    bio: row.bio,
    externalUrl: row.external_url,
    followersCount: row.followers_count,
    followingCount: row.following_count,
    postsCount: row.posts_count,
    igtvVideoCount: row.igtv_video_count,
    totalMediaCount: row.total_media_count,
    isProfessionalAccount: row.is_professional_account,
    hasClips: row.has_clips,
    businessCategoryName: row.business_category_name,
    status: row.status,
    lastScrapedAt: row.last_scraped_at,
    lastCheckedAt: row.last_checked_at,
    nextCheckAt: row.next_check_at,
    lastError: row.last_error,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function createProfile(data) {
  const sql = `
    INSERT INTO monitored_profiles
      (name, team, instagram_id, username, full_name, profile_url, profile_pic_url, profile_pic_hd_url,
       bio, external_url, followers_count, following_count, posts_count, igtv_video_count,
       total_media_count, is_professional_account, has_clips, business_category_name,
       status, last_scraped_at, next_check_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, DATE_ADD(NOW(), INTERVAL 24 HOUR))
  `;
  const [result] = await db.execute(sql, [
    dbValue(data.name),
    dbValue(data.team),
    dbValue(data.instagramId),
    dbValue(data.username),
    dbValue(data.fullName),
    dbValue(data.profileUrl),
    dbValue(data.profilePicUrl),
    dbValue(data.profilePicHdUrl),
    dbValue(data.bio),
    dbValue(data.externalUrl),
    dbValue(data.followersCount),
    dbValue(data.followingCount),
    dbValue(data.postsCount),
    dbValue(data.igtvVideoCount),
    dbValue(data.totalMediaCount),
    data.isProfessionalAccount ? 1 : 0,
    data.hasClips ? 1 : 0,
    dbValue(data.businessCategoryName),
    dbValue(data.scrapedAt || new Date()),
  ]);
  return result.insertId;
}

async function findById(id) {
  const [rows] = await db.execute(
    "SELECT * FROM monitored_profiles WHERE id = ?",
    [id],
  );
  return mapProfileRow(rows[0]);
}

async function findByProfileUrl(profileUrl) {
  const [rows] = await db.execute(
    "SELECT * FROM monitored_profiles WHERE profile_url = ?",
    [profileUrl],
  );
  return mapProfileRow(rows[0]);
}

async function getAllProfiles() {
  const [rows] = await db.execute(
    "SELECT * FROM monitored_profiles ORDER BY created_at DESC",
  );
  return rows.map(mapProfileRow);
}

async function updateProfile(id, fields) {
  const columnMap = {
    name: "name",
    team: "team",
    instagramId: "instagram_id",
    username: "username",
    fullName: "full_name",
    profileUrl: "profile_url",
    profilePicUrl: "profile_pic_url",
    profilePicHdUrl: "profile_pic_hd_url",
    bio: "bio",
    externalUrl: "external_url",
    followersCount: "followers_count",
    followingCount: "following_count",
    postsCount: "posts_count",
    igtvVideoCount: "igtv_video_count",
    totalMediaCount: "total_media_count",
    isProfessionalAccount: "is_professional_account",
    hasClips: "has_clips",
    businessCategoryName: "business_category_name",
    status: "status",
    lastScrapedAt: "last_scraped_at",
    lastCheckedAt: "last_checked_at",
    nextCheckAt: "next_check_at",
    lastError: "last_error",
  };

  const updates = [];
  const values = [];
  for (const [key, value] of Object.entries(fields)) {
    const column = columnMap[key];
    if (column && value !== undefined) {
      updates.push(`${column} = ?`);
      values.push(dbValue(value));
    }
  }
  if (updates.length === 0) return;
  values.push(id);
  await db.execute(
    `UPDATE monitored_profiles SET ${updates.join(", ")} WHERE id = ?`,
    values,
  );
}

async function deleteProfile(id) {
  await db.execute("DELETE FROM monitored_profiles WHERE id = ?", [id]);
}

async function getDueProfiles(limit = 50) {
  const [rows] = await db.execute(
    `SELECT * FROM monitored_profiles
     WHERE status = 'active' AND next_check_at <= NOW()
     ORDER BY next_check_at ASC
     LIMIT ?`,
    [limit],
  );
  return rows.map(mapProfileRow);
}

export {
  createProfile,
  findById,
  findByProfileUrl,
  getAllProfiles,
  updateProfile,
  deleteProfile,
  getDueProfiles,
};
