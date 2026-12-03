import db from "../config/db.config.js";

// Helper: replace undefined with null for SQL binding
const dbValue = (value) => (value === undefined ? null : value);

async function createSnapshot(data) {
  const sql = `
    INSERT INTO profile_snapshots
      (profile_id, instagram_id, username, full_name, profile_url, profile_pic_url, profile_pic_hd_url,
       bio, external_url, followers_count, following_count, posts_count, igtv_video_count,
       total_media_count, is_professional_account, has_clips, business_category_name, scraped_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;
  const [result] = await db.execute(sql, [
    dbValue(data.profileId),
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

async function getLatestSnapshot(profileId) {
  const [rows] = await db.execute(
    `SELECT * FROM profile_snapshots WHERE profile_id = ? ORDER BY scraped_at DESC LIMIT 1`,
    [profileId],
  );
  return rows[0] || null;
}

async function getHistory(profileId, limit = 100) {
  const [rows] = await db.execute(
    `SELECT scraped_at, followers_count, following_count, posts_count, igtv_video_count, total_media_count
     FROM profile_snapshots
     WHERE profile_id = ?
     ORDER BY scraped_at ASC
     LIMIT ?`,
    [profileId, limit],
  );
  return rows.map((row) => ({
    date: row.scraped_at,
    followers: row.followers_count,
    following: row.following_count,
    posts: row.posts_count,
    igtvVideos: row.igtv_video_count,
    totalMedia: row.total_media_count,
  }));
}

export { createSnapshot, getLatestSnapshot, getHistory };
