const db = require('./db');

exports.getProfileByUserId = (userId) =>
  db.get('SELECT * FROM user_profiles WHERE user_id = ?', [userId]);

exports.upsertProfile = async (userId, payload) => {
  const now = new Date().toISOString();

  await db.run(
    `INSERT INTO user_profiles (user_id, date_of_birth, gender, company_name, verified, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET
        date_of_birth = excluded.date_of_birth,
        gender = excluded.gender,
        company_name = excluded.company_name,
        verified = excluded.verified,
        updated_at = excluded.updated_at`,
    [
      userId,
      payload.date_of_birth || null,
      payload.gender || null,
      payload.company_name || null,
      payload.verified ? 1 : 0,
      now,
      now
    ]
  );

  return exports.getProfileByUserId(userId);
};


