import "dotenv/config";
import pool from "../src/db.js";

const buyers = [
  { userId: 7, fullName: "Jonathan Silitonga", address: "Kawasan Rangkui, Pangkalpinang, Kepulauan Bangka Belitung", lat: -2.15, lng: 106.12 },
  { userId: 8, fullName: "Dina Kurnia", address: "Kawasan Gabek, Pangkalpinang, Kepulauan Bangka Belitung", lat: -2.11, lng: 106.12 },
  { userId: 9, fullName: "jojo", address: "Kawasan Gerunggang, Pangkalpinang, Kepulauan Bangka Belitung", lat: -2.12, lng: 106.07 },
  { userId: 11, fullName: "Denny", address: "Kawasan Bukit Intan, Pangkalpinang, Kepulauan Bangka Belitung", lat: -2.15, lng: 106.14 },
];

const expectedNames = new Map(buyers.map(({ userId, fullName }) => [userId, fullName]));
const connection = await pool.getConnection();

try {
  const [databaseRows] = await connection.query("SELECT DATABASE() AS database_name");
  if (databaseRows[0]?.database_name !== "kampungegg_gis") {
    throw new Error("Migration hanya boleh dijalankan pada database kampungegg_gis.");
  }

  const ids = buyers.map(({ userId }) => userId);
  const placeholders = ids.map(() => "?").join(",");
  const [users] = await connection.execute(
    `SELECT user_id, full_name, role, SHA2(password_hash, 256) AS password_fingerprint
     FROM users WHERE user_id IN (${placeholders}) ORDER BY user_id`,
    ids,
  );
  if (users.length !== buyers.length || users.some((user) =>
    user.role !== "BUYER" || expectedNames.get(user.user_id) !== user.full_name)) {
    throw new Error("Data akun BUYER target tidak sesuai; migration dihentikan tanpa memperbarui profil.");
  }
  const passwordFingerprints = new Map(users.map((user) => [user.user_id, user.password_fingerprint]));

  const [columns] = await connection.execute(
    `SELECT COLUMN_NAME FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'users'
       AND COLUMN_NAME IN ('address', 'location')`,
  );
  const existingColumns = new Set(columns.map(({ COLUMN_NAME }) => COLUMN_NAME));
  if (!existingColumns.has("address")) {
    await connection.query("ALTER TABLE users ADD COLUMN address TEXT NULL");
  }
  if (!existingColumns.has("location")) {
    await connection.query("ALTER TABLE users ADD COLUMN location POINT SRID 4326 NULL");
  }

  await connection.beginTransaction();
  for (const buyer of buyers) {
    const pointWkt = `POINT(${buyer.lng} ${buyer.lat})`;
    const [nearestFarms] = await connection.execute(
      `SELECT MIN(ST_Distance_Sphere(
         f.location, ST_GeomFromText(?, 4326, 'axis-order=long-lat')
       )) AS distance_m FROM farms f`,
      [pointWkt],
    );
    const distanceMeters = Number(nearestFarms[0]?.distance_m);
    if (!Number.isFinite(distanceMeters) || distanceMeters < 1000 || distanceMeters > 3000) {
      throw new Error(`Titik awal akun ${buyer.userId} tidak berada 1–3 km dari peternakan.`);
    }

    await connection.execute(
      `UPDATE users
       SET address = ?, location = ST_GeomFromText(?, 4326, 'axis-order=long-lat')
       WHERE user_id = ? AND role = 'BUYER'`,
      [buyer.address, pointWkt, buyer.userId],
    );
  }

  const [updatedUsers] = await connection.execute(
    `SELECT user_id, full_name, role, address,
       ST_X(location) AS latitude, ST_Y(location) AS longitude,
       SHA2(password_hash, 256) AS password_fingerprint
     FROM users WHERE user_id IN (${placeholders}) ORDER BY user_id`,
    ids,
  );
  if (updatedUsers.length !== buyers.length || updatedUsers.some((user) => {
    const expected = buyers.find((buyer) => buyer.userId === user.user_id);
    return !expected || user.role !== "BUYER" || user.full_name !== expected.fullName ||
      user.address !== expected.address ||
      Math.abs(Number(user.latitude) - expected.lat) > 0.000001 ||
      Math.abs(Number(user.longitude) - expected.lng) > 0.000001 ||
      passwordFingerprints.get(user.user_id) !== user.password_fingerprint;
  })) {
    throw new Error("Verifikasi profil atau fingerprint password gagal; pembaruan dibatalkan.");
  }

  await connection.commit();
  console.log("Lokasi default 4 akun BUYER disimpan; password_hash terverifikasi tetap utuh.");
} catch (error) {
  try {
    await connection.rollback();
  } catch (rollbackError) {
    console.error("Rollback profile gagal:", rollbackError.message);
  }
  console.error("Migration lokasi pembeli gagal:", error.message);
  process.exitCode = 1;
} finally {
  connection.release();
  await pool.end();
}
