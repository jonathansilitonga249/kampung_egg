import "dotenv/config";
import bcrypt from "bcryptjs";
import pool from "../src/db.js";

const accounts = [
  { phoneNumber: "081271001101", password: "serpi123" },
  { phoneNumber: "081271001102", password: "budi1234" },
  { phoneNumber: "081271001103", password: "siti1234" },
  { phoneNumber: "081271001104", password: "hendra12" },
  { phoneNumber: "081271001105", password: "rina1234" },
  { phoneNumber: "081271001106", password: "ahmad123" },
  { phoneNumber: "089876543210", password: "jonathan" },
  { phoneNumber: "085267002201", password: "dina1234" },
  { phoneNumber: "0987654321", password: "jojo1234" },
  { phoneNumber: "0812345678", password: "serpip12" },
  { phoneNumber: "0808080808", password: "denny123" },
];

const localHosts = new Set(["localhost", "127.0.0.1", "::1"]);
if (!localHosts.has(String(process.env.DB_HOST || "").toLowerCase()) || process.env.DB_NAME !== "kampungegg_gis") {
  throw new Error("Reset demo hanya diizinkan untuk database kampungegg_gis pada host lokal.");
}

const connection = await pool.getConnection();

try {
  await connection.beginTransaction();

  for (const account of accounts) {
    const passwordHash = await bcrypt.hash(account.password, 10);
    const [result] = await connection.execute(
      "UPDATE users SET password_hash = ? WHERE phone_number = ?",
      [passwordHash, account.phoneNumber],
    );

    if (result.affectedRows === 0) {
      throw new Error(`Akun dengan nomor ${account.phoneNumber} tidak ditemukan.`);
    }
  }

  const [rows] = await connection.execute(
    `SELECT phone_number, password_hash FROM users
     WHERE phone_number IN (${accounts.map(() => "?").join(",")})`,
    accounts.map(({ phoneNumber }) => phoneNumber),
  );
  const hashesByPhone = new Map(rows.map((row) => [row.phone_number, row.password_hash]));
  for (const account of accounts) {
    const storedHash = hashesByPhone.get(account.phoneNumber);
    if (!storedHash || !(await bcrypt.compare(account.password, storedHash))) {
      throw new Error(`Verifikasi hash gagal untuk akun ${account.phoneNumber}.`);
    }
  }

  await connection.commit();
  console.log(`Password akun demo diperbarui dan diverifikasi (${accounts.length} akun).`);
} catch (error) {
  await connection.rollback();
  throw error;
} finally {
  connection.release();
  await pool.end();
}
