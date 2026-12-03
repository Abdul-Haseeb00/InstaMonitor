import db from "../config/db.config.js";

async function getStats(req, res, next) {
  try {
    const [totalProfilesResult] = await db.execute(
      "SELECT COUNT(*) as count FROM monitored_profiles",
    );
    const totalProfiles = totalProfilesResult[0].count;

    const [totalFollowersResult] = await db.execute(
      "SELECT SUM(followers_count) as total FROM monitored_profiles",
    );
    const totalFollowers = totalFollowersResult[0].total || 0;

    const [checked24hResult] = await db.execute(
      "SELECT COUNT(*) as count FROM monitored_profiles WHERE last_scraped_at >= NOW() - INTERVAL 24 HOUR",
    );
    const profilesChecked24h = checked24hResult[0].count;

    const [errorResult] = await db.execute(
      "SELECT COUNT(*) as count FROM monitored_profiles WHERE status = 'error'",
    );
    const profilesInError = errorResult[0].count;

    // Optional: total posts across all profiles
    const [totalPostsResult] = await db.execute(
      "SELECT SUM(posts_count) as total FROM monitored_profiles",
    );
    const totalPosts = totalPostsResult[0].total || 0;

    res.json({
      success: true,
      data: {
        totalProfiles,
        totalFollowers,
        totalPosts,
        profilesChecked24h,
        profilesInError,
      },
    });
  } catch (error) {
    next(error);
  }
}

export { getStats };
