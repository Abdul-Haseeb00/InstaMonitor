import db from "../config/db.config.js";

function mapChangeRow(row) {
  return {
    id: row.id,
    profileId: row.profile_id,
    fieldName: row.field_name,
    oldValue: row.old_value,
    newValue: row.new_value,
    changeType: row.change_type,
    createdAt: row.created_at, // camelCase for frontend
  };
}

async function createChangeEvent({
  profileId,
  fieldName,
  oldValue,
  newValue,
  changeType,
}) {
  const sql = `
    INSERT INTO profile_change_events (profile_id, field_name, old_value, new_value, change_type)
    VALUES (?, ?, ?, ?, ?)
  `;
  await db.execute(sql, [profileId, fieldName, oldValue, newValue, changeType]);
}

async function getChangesForProfile(profileId, limit = 50) {
  const [rows] = await db.execute(
    `SELECT * FROM profile_change_events WHERE profile_id = ? ORDER BY created_at DESC LIMIT ?`,
    [profileId, limit],
  );
  return rows.map(mapChangeRow);
}

export { createChangeEvent, getChangesForProfile };
