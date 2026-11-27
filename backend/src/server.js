import "dotenv/config";
import express from "express";
import cors from "cors";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import pool from "./db.js";
import { authenticate, requireRole } from "./middleware/auth.js";
import { getBatchStateForAge, getSellableBatch, isEggCategory } from "./lib/freshness.js";
import { syncEggBatchFreshness, syncEggProductBatches } from "./lib/eggBatchSync.js";
import { canTransitionOrder } from "./lib/orderStatus.js";
import { validateRequestedStock } from "./lib/orderStock.js";

const app = express();
const port = Number(process.env.PORT || 4000);
const frontendOrigin = process.env.FRONTEND_ORIGIN || "http://localhost:5173";
const allowedOrigins = new Set([frontendOrigin, "http://localhost:5173", "http://127.0.0.1:5173"]);

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.has(origin)) return callback(null, true);
    return callback(new Error("Origin tidak diizinkan oleh kebijakan CORS."));
  },
}));
app.use(express.json({ limit: "1mb" }));

function httpError(status, message, details = {}) {
  const error = new Error(message);
  error.status = status;
  error.details = details;
  return error;
}

function readCoordinates(query) {
  const lat = Number(query.lat);
  const lng = Number(query.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    throw httpError(400, "Koordinat latitude dan longitude tidak valid.");
  }
  return { lat, lng };
}

function geoPointWkt({ lat, lng }) {
  return `POINT(${lng} ${lat})`;
}

function validateFarmInput(body) {
  const farmName = String(body.farm_name || "").trim();
  const address = String(body.address || "").trim();
  const lat = Number(body.lat);
  const lng = Number(body.lng);
  if (!farmName || !address || !Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    throw httpError(400, "Nama peternakan, alamat, dan koordinat valid wajib diisi.");
  }
  return { farmName, address, lat, lng };
}

function validateBuyerInput(body) {
  const address = String(body.address || "").trim();
  const rawLat = body.latitude ?? body.lat;
  const rawLng = body.longitude ?? body.lng;
  const lat = Number(rawLat);
  const lng = Number(rawLng);
  if (!address || rawLat === undefined || rawLat === null || rawLat === "" ||
      rawLng === undefined || rawLng === null || rawLng === "" ||
      !Number.isFinite(lat) || !Number.isFinite(lng) ||
      lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    throw httpError(400, "Alamat pembeli dan koordinat latitude/longitude yang valid wajib diisi.");
  }
  return { address, lat, lng };
}

function isValidDateOnly(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

async function getHarvestAgeDays(connection, harvestDate) {
  const [rows] = await connection.execute("SELECT DATEDIFF(CURDATE(), ?) AS age_days", [harvestDate]);
  return Number(rows[0].age_days);
}

function asyncRoute(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

app.get("/api/health", asyncRoute(async (_req, res) => {
  await pool.query("SELECT 1");
  res.json({ status: "ok", database: "connected" });
}));

app.post("/api/auth/register", asyncRoute(async (req, res) => {
  const fullName = String(req.body.full_name || "").trim();
  const phoneNumber = String(req.body.phone_number || "").trim();
  const password = String(req.body.password || "");
  const role = req.body.role;
  if (!fullName || !/^[0-9+]{8,15}$/.test(phoneNumber) || password.length < 8 || !["BUYER", "FARMER"].includes(role)) {
    throw httpError(400, "Nama, nomor telepon valid, kata sandi minimal 8 karakter, dan peran BUYER/FARMER wajib diisi.");
  }

  let farmInput;
  let buyerInput;
  if (role === "FARMER") farmInput = validateFarmInput(req.body);
  if (role === "BUYER") buyerInput = validateBuyerInput(req.body);

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [existing] = await connection.execute("SELECT user_id FROM users WHERE phone_number = ? FOR UPDATE", [phoneNumber]);
    if (existing.length) throw httpError(409, "Nomor telepon sudah terdaftar.");

    const passwordHash = await bcrypt.hash(password, 10);
    const [userResult] = buyerInput
      ? await connection.execute(
        `INSERT INTO users (full_name, phone_number, password_hash, role, address, location)
         VALUES (?, ?, ?, ?, ?, ST_GeomFromText(?, 4326, 'axis-order=long-lat'))`,
        [fullName, phoneNumber, passwordHash, role, buyerInput.address, geoPointWkt(buyerInput)],
      )
      : await connection.execute(
        "INSERT INTO users (full_name, phone_number, password_hash, role) VALUES (?, ?, ?, ?)",
        [fullName, phoneNumber, passwordHash, role],
      );
    if (farmInput) {
      await connection.execute(
        "INSERT INTO farms (user_id, farm_name, address, location) VALUES (?, ?, ?, ST_GeomFromText(?, 4326, 'axis-order=long-lat'))",
        [userResult.insertId, farmInput.farmName, farmInput.address, geoPointWkt(farmInput)],
      );
    }
    await connection.commit();
    const user = {
      user_id: userResult.insertId,
      full_name: fullName,
      phone_number: phoneNumber,
      role,
      address: buyerInput?.address ?? null,
      latitude: buyerInput?.lat ?? null,
      longitude: buyerInput?.lng ?? null,
    };
    const token = jwt.sign(
      { user_id: user.user_id, full_name: user.full_name, phone_number: user.phone_number, role: user.role },
      process.env.JWT_SECRET,
      {
        expiresIn: process.env.JWT_EXPIRES_IN || "7d",
      },
    );
    res.status(201).json({ token, user });
  } catch (error) {
    await connection.rollback();
    if (error.code === "ER_DUP_ENTRY") throw httpError(409, "Nomor telepon sudah terdaftar.");
    throw error;
  } finally {
    connection.release();
  }
}));

app.post("/api/auth/login", asyncRoute(async (req, res) => {
  const phoneNumber = String(req.body.phone_number || "").trim();
  const password = String(req.body.password || "");
  const [rows] = await pool.execute(
    `SELECT user_id, full_name, phone_number, password_hash, role, address,
       ST_X(location) AS latitude, ST_Y(location) AS longitude
     FROM users WHERE phone_number = ?`,
    [phoneNumber],
  );
  const userRow = rows[0];
  if (!userRow || !(await bcrypt.compare(password, userRow.password_hash))) {
    throw httpError(401, "Nomor telepon atau kata sandi salah.");
  }
  const user = {
    user_id: userRow.user_id,
    full_name: userRow.full_name,
    phone_number: userRow.phone_number,
    role: userRow.role,
    address: userRow.address ?? null,
    latitude: userRow.latitude == null ? null : Number(userRow.latitude),
    longitude: userRow.longitude == null ? null : Number(userRow.longitude),
  };
  const token = jwt.sign(
    { user_id: user.user_id, full_name: user.full_name, phone_number: user.phone_number, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "7d" },
  );
  res.json({ token, user });
}));

app.get("/api/auth/me", authenticate, asyncRoute(async (req, res) => {
  const [rows] = await pool.execute(
    `SELECT user_id, full_name, phone_number, role, address,
       ST_X(location) AS latitude, ST_Y(location) AS longitude
     FROM users WHERE user_id = ?`,
    [req.user.user_id],
  );
  const userRow = rows[0];
  if (!userRow) throw httpError(404, "Akun tidak ditemukan.");
  res.json({
    user: {
      user_id: userRow.user_id,
      full_name: userRow.full_name,
      phone_number: userRow.phone_number,
      role: userRow.role,
      address: userRow.address ?? null,
      latitude: userRow.latitude == null ? null : Number(userRow.latitude),
      longitude: userRow.longitude == null ? null : Number(userRow.longitude),
    },
  });
}));

app.get("/api/categories", asyncRoute(async (_req, res) => {
  const [rows] = await pool.query("SELECT category_id, category_name, description FROM categories ORDER BY category_id");
  res.json(rows);
}));

app.get("/api/farms", asyncRoute(async (req, res) => {
  await syncEggBatchFreshness(pool);
  const parameters = [];
  let selectDistance = "NULL AS distance_m";
  let whereDistance = "";
  if (req.query.lat !== undefined || req.query.lng !== undefined) {
    const coords = readCoordinates(req.query);
    const point = geoPointWkt(coords);
    selectDistance = "ST_Distance_Sphere(f.location, ST_GeomFromText(?, 4326, 'axis-order=long-lat')) AS distance_m";
    parameters.push(point);
    if (req.query.radiusKm !== undefined) {
      const radius = Number(req.query.radiusKm);
      if (!Number.isFinite(radius) || radius <= 0 || radius > 100) throw httpError(400, "Radius harus antara 0 dan 100 km.");
      whereDistance = "HAVING distance_m <= ?";
    }
  }
  const sql = `
    SELECT f.farm_id, f.user_id, f.farm_name, f.address,
      ST_Y(f.location) AS lng,
      ST_X(f.location) AS lat,
      u.full_name AS farmer_name, ${selectDistance},
      COUNT(DISTINCT CASE
        WHEN p.product_id IS NOT NULL AND (
          p.category_id = 4 OR
          (p.category_id IN (1, 2, 3) AND eb.current_quantity > 0
            AND DATEDIFF(CURRENT_DATE(), eb.harvest_date) BETWEEN 0 AND 14)
        ) THEN p.product_id
      END) AS product_count
    FROM farms f
    JOIN users u ON u.user_id = f.user_id
    LEFT JOIN products p ON p.farm_id = f.farm_id AND p.stock_quantity > 0
    LEFT JOIN egg_batches eb ON eb.product_id = p.product_id AND p.category_id IN (1, 2, 3)
    GROUP BY f.farm_id, f.user_id, f.farm_name, f.address, f.location, u.full_name
    ${whereDistance}
    ORDER BY distance_m IS NULL, distance_m, f.farm_name`;
  if (whereDistance) parameters.push(Number(req.query.radiusKm) * 1000);
  const [rows] = await pool.execute(sql, parameters);
  res.json(rows);
}));

app.get("/api/products", asyncRoute(async (req, res) => {
  await syncEggBatchFreshness(pool);
  const selectParameters = [];
  const filterParameters = [];
  const spatialWhereParameters = [];
  let selectDistance = "NULL AS distance_m";
  let whereDistance = "";
  if (req.query.lat !== undefined || req.query.lng !== undefined) {
    const point = geoPointWkt(readCoordinates(req.query));
    selectDistance = "ST_Distance_Sphere(f.location, ST_GeomFromText(?, 4326, 'axis-order=long-lat')) AS distance_m";
    selectParameters.push(point);
    if (req.query.radiusKm !== undefined) {
      const radiusKm = Number(req.query.radiusKm);
      if (!Number.isFinite(radiusKm) || radiusKm <= 0 || radiusKm > 100) throw httpError(400, "Radius harus antara 0 dan 100 km.");
      whereDistance = `AND ST_Distance_Sphere(f.location, ST_GeomFromText(?, 4326, 'axis-order=long-lat')) <= ?`;
      spatialWhereParameters.push(point, radiusKm * 1000);
    }
  }
  let categoryFilter = "";
  if (req.query.categoryId) {
    const categoryId = Number(req.query.categoryId);
    if (!Number.isInteger(categoryId) || categoryId < 1) throw httpError(400, "Kategori tidak valid.");
    categoryFilter = "AND c.category_id = ?";
    filterParameters.push(categoryId);
  }
  if (req.query.farmId) {
    const farmId = Number(req.query.farmId);
    if (!Number.isInteger(farmId) || farmId < 1) throw httpError(400, "Peternakan tidak valid.");
    categoryFilter += " AND f.farm_id = ?";
    filterParameters.push(farmId);
  }
  const parameters = [...selectParameters, ...filterParameters, ...spatialWhereParameters];
  const [products] = await pool.execute(`
    SELECT p.product_id, p.farm_id, p.category_id, p.product_name, p.price,
      p.stock_quantity, p.weight_kg, c.category_name, f.farm_name, f.address,
      ${selectDistance}
    FROM products p
    JOIN categories c ON c.category_id = p.category_id
    JOIN farms f ON f.farm_id = p.farm_id
    WHERE p.stock_quantity > 0 ${categoryFilter} ${whereDistance}
    ORDER BY distance_m IS NULL, distance_m, p.product_name`, parameters);

  if (!products.length) return res.json([]);
  const productIds = products.map(({ product_id }) => product_id);
  const placeholders = productIds.map(() => "?").join(",");
  const [batches] = await pool.execute(
    `SELECT b.batch_id, b.product_id, b.harvest_date, b.initial_quantity, b.current_quantity, b.discount_rate, b.status,
       DATEDIFF(CURDATE(), b.harvest_date) AS age_days
     FROM egg_batches b JOIN products p ON p.product_id = b.product_id
     WHERE b.product_id IN (${placeholders}) AND p.category_id IN (1, 2, 3)
       AND b.current_quantity > 0 ORDER BY b.harvest_date, b.batch_id`,
    productIds,
  );
  const batchesByProduct = new Map();
  for (const batch of batches) {
    const list = batchesByProduct.get(batch.product_id) || [];
    list.push(batch);
    batchesByProduct.set(batch.product_id, list);
  }

  const catalog = products.flatMap((product) => {
    if (!isEggCategory(product.category_id)) {
      return [{ ...product, batches: [], available_quantity: product.stock_quantity }];
    }
    const visibleBatches = (batchesByProduct.get(product.product_id) || [])
      .map((batch) => getSellableBatch(batch, product.price))
      .filter((batch) => batch.status !== "EXPIRED" && batch.status !== "FUTURE");
    const batchStock = visibleBatches.reduce((total, batch) => total + batch.current_quantity, 0);
    if (!visibleBatches.length || batchStock <= 0) return [];
    return [{
      ...product,
      available_quantity: Math.min(product.stock_quantity, batchStock),
      batches: visibleBatches,
    }];
  });
  res.json(catalog);
}));

app.get("/api/farmer/farm", authenticate, requireRole("FARMER"), asyncRoute(async (req, res) => {
  const [rows] = await pool.execute(`
    SELECT farm_id, farm_name, address,
      ST_Y(location) AS lng,
      ST_X(location) AS lat
    FROM farms WHERE user_id = ?`, [req.user.user_id]);
  if (!rows.length) throw httpError(404, "Profil peternakan belum tersedia.");
  res.json(rows[0]);
}));

app.put("/api/farmer/farm", authenticate, requireRole("FARMER"), asyncRoute(async (req, res) => {
  const farm = validateFarmInput(req.body);
  const [result] = await pool.execute(
    "UPDATE farms SET farm_name = ?, address = ?, location = ST_GeomFromText(?, 4326, 'axis-order=long-lat') WHERE user_id = ?",
    [farm.farmName, farm.address, geoPointWkt(farm), req.user.user_id],
  );
  if (!result.affectedRows) throw httpError(404, "Profil peternakan tidak ditemukan.");
  res.json({ message: "Profil peternakan diperbarui." });
}));

app.get("/api/farmer/products", authenticate, requireRole("FARMER"), asyncRoute(async (req, res) => {
  await syncEggBatchFreshness(pool);
  const [rows] = await pool.execute(`
    SELECT p.product_id, p.farm_id, p.category_id, p.product_name, p.price, p.stock_quantity, p.weight_kg,
      c.category_name
    FROM products p JOIN categories c ON c.category_id = p.category_id
    JOIN farms f ON f.farm_id = p.farm_id WHERE f.user_id = ? ORDER BY p.product_id DESC`, [req.user.user_id]);
  const ids = rows.map((row) => row.product_id);
  if (!ids.length) return res.json([]);
  const [batches] = await pool.query(
    `SELECT b.*, DATEDIFF(CURDATE(), b.harvest_date) AS age_days
     FROM egg_batches b JOIN products p ON p.product_id = b.product_id
     JOIN farms f ON f.farm_id = p.farm_id
     WHERE f.user_id = ? AND p.category_id IN (1, 2, 3) ORDER BY b.harvest_date DESC`, [req.user.user_id]);
  const byProduct = new Map();
  for (const batch of batches) {
    const list = byProduct.get(batch.product_id) || [];
    list.push({
      ...batch,
      ...getBatchStateForAge(Number(batch.age_days), batch.discount_rate),
    });
    byProduct.set(batch.product_id, list);
  }
  res.json(rows.map((row) => ({ ...row, batches: byProduct.get(row.product_id) || [] })));
}));

app.post("/api/farmer/products", authenticate, requireRole("FARMER"), asyncRoute(async (req, res) => {
  const productName = String(req.body.product_name || "").trim();
  const categoryId = Number(req.body.category_id);
  const price = Number(req.body.price);
  const weight = req.body.weight_kg === "" || req.body.weight_kg == null ? null : Number(req.body.weight_kg);
  const initialStock = Number(req.body.stock_quantity || 0);
  if (!productName || !Number.isInteger(categoryId) || categoryId < 1 || !Number.isFinite(price) || price <= 0 ||
      !Number.isInteger(initialStock) || initialStock < 0 ||
      (categoryId === 4 && (!Number.isFinite(weight) || weight <= 0)) ||
      (categoryId !== 4 && weight !== null)) {
    throw httpError(400, "Periksa nama, kategori, harga, stok awal, dan bobot produk.");
  }
  const [farmRows] = await pool.execute("SELECT farm_id FROM farms WHERE user_id = ?", [req.user.user_id]);
  if (!farmRows.length) throw httpError(404, "Profil peternakan tidak ditemukan.");
  const [categoryRows] = await pool.execute("SELECT category_id FROM categories WHERE category_id = ?", [categoryId]);
  if (!categoryRows.length) throw httpError(400, "Kategori tidak ditemukan.");
  if (isEggCategory(categoryId) && initialStock > 0) {
    throw httpError(400, "Stok telur ditambahkan melalui batch panen agar stok produk dan batch selalu sinkron.");
  }
  const [result] = await pool.execute(
    "INSERT INTO products (farm_id, category_id, product_name, price, stock_quantity, weight_kg) VALUES (?, ?, ?, ?, ?, ?)",
    [farmRows[0].farm_id, categoryId, productName, price, initialStock, weight],
  );
  res.status(201).json({ product_id: result.insertId });
}));

app.patch("/api/farmer/products/:productId", authenticate, requireRole("FARMER"), asyncRoute(async (req, res) => {
  const productId = Number(req.params.productId);
  if (!Number.isInteger(productId) || productId < 1) throw httpError(400, "Produk tidak valid.");
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute(
      `SELECT p.product_id, p.category_id, p.stock_quantity FROM products p
       JOIN farms f ON f.farm_id = p.farm_id WHERE p.product_id = ? AND f.user_id = ? FOR UPDATE`,
      [productId, req.user.user_id],
    );
    if (!rows.length) throw httpError(404, "Produk tidak ditemukan.");
    const name = req.body.product_name === undefined ? null : String(req.body.product_name).trim();
    const price = req.body.price === undefined ? null : Number(req.body.price);
    const stock = req.body.stock_quantity === undefined ? null : Number(req.body.stock_quantity);
    if (name === "" || (price !== null && (!Number.isFinite(price) || price <= 0)) ||
        (stock !== null && (!Number.isInteger(stock) || stock < 0)) ||
        (stock !== null && isEggCategory(rows[0].category_id))) {
      throw httpError(400, "Nama/harga tidak valid; stok telur harus dikelola melalui batch.");
    }
    await connection.execute(
      "UPDATE products SET product_name = COALESCE(?, product_name), price = COALESCE(?, price), stock_quantity = COALESCE(?, stock_quantity) WHERE product_id = ?",
      [name, price, stock, productId],
    );
    await connection.commit();
    res.json({ message: "Produk diperbarui." });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}));

app.post("/api/farmer/products/:productId/batches", authenticate, requireRole("FARMER"), asyncRoute(async (req, res) => {
  const productId = Number(req.params.productId);
  const harvestDate = String(req.body.harvest_date || "");
  const quantity = Number(req.body.quantity);
  const rawDiscountRate = req.body.discount_rate;
  const discountRate = rawDiscountRate === undefined || rawDiscountRate === null || rawDiscountRate === ""
    ? 0
    : Number(rawDiscountRate);
  if (!Number.isInteger(productId) || productId < 1 || !isValidDateOnly(harvestDate) ||
      !Number.isInteger(quantity) || quantity <= 0) {
    throw httpError(400, "Tanggal panen dan jumlah batch wajib valid.");
  }
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute(
      `SELECT p.category_id FROM products p JOIN farms f ON f.farm_id = p.farm_id
       WHERE p.product_id = ? AND f.user_id = ? FOR UPDATE`,
      [productId, req.user.user_id],
    );
    if (!rows.length) throw httpError(404, "Produk tidak ditemukan.");
    if (!isEggCategory(rows[0].category_id)) throw httpError(400, "Batch panen hanya berlaku untuk produk telur.");
    const ageDays = await getHarvestAgeDays(connection, harvestDate);
    if (ageDays < 0) throw httpError(400, "Tanggal panen tidak boleh di masa depan.");
    if (ageDays > 14) throw httpError(400, "Batch telur berusia lebih dari 14 hari tidak dapat ditambahkan.");
    if (ageDays >= 10 && (!Number.isFinite(discountRate) || discountRate < 0 || discountRate > 100)) {
      throw httpError(400, "Diskon batch harus berada pada rentang 0–100%.");
    }
    const batchState = getBatchStateForAge(ageDays, discountRate);
    const [result] = await connection.execute(
      "INSERT INTO egg_batches (product_id, harvest_date, initial_quantity, current_quantity, discount_rate, status) VALUES (?, ?, ?, ?, ?, ?)",
      [productId, harvestDate, quantity, quantity, batchState.discount_rate, batchState.status],
    );
    await syncEggProductBatches(connection, productId);
    await connection.commit();
    res.status(201).json({ batch_id: result.insertId });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}));

const updateFarmerBatch = asyncRoute(async (req, res) => {
  const batchId = Number(req.params.batchId);
  if (!Number.isInteger(batchId) || batchId < 1) throw httpError(400, "Batch tidak valid.");

  const [ownershipRows] = await pool.execute(
    `SELECT b.product_id FROM egg_batches b
     JOIN products p ON p.product_id = b.product_id
     JOIN farms f ON f.farm_id = p.farm_id
     WHERE b.batch_id = ? AND f.user_id = ?`,
    [batchId, req.user.user_id],
  );
  if (!ownershipRows.length) throw httpError(404, "Batch tidak ditemukan.");
  const productId = ownershipRows[0].product_id;

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [productRows] = await connection.execute(
      `SELECT p.category_id FROM products p
       JOIN farms f ON f.farm_id = p.farm_id
       WHERE p.product_id = ? AND f.user_id = ? FOR UPDATE`,
      [productId, req.user.user_id],
    );
    if (!productRows.length) throw httpError(404, "Batch tidak ditemukan.");
    if (!isEggCategory(productRows[0].category_id)) throw httpError(400, "Batch panen hanya berlaku untuk produk telur.");
    const [batchRows] = await connection.execute(
      `SELECT current_quantity, initial_quantity, discount_rate, harvest_date
       FROM egg_batches WHERE batch_id = ? AND product_id = ? FOR UPDATE`,
      [batchId, productId],
    );
    if (!batchRows.length) throw httpError(404, "Batch tidak ditemukan.");
    const batch = batchRows[0];
    const harvestDate = req.body.harvest_date === undefined
      ? String(batch.harvest_date).slice(0, 10)
      : String(req.body.harvest_date);
    if (!isValidDateOnly(harvestDate)) throw httpError(400, "Tanggal panen tidak valid.");
    const requestedCurrentQuantity = req.body.current_quantity === undefined
      ? Number(batch.current_quantity)
      : Number(req.body.current_quantity);
    const initialQuantity = req.body.initial_quantity === undefined
      ? Number(batch.initial_quantity)
      : Number(req.body.initial_quantity);
    const rawDiscountRate = req.body.discount_rate === undefined
      ? Number(batch.discount_rate)
      : req.body.discount_rate === null || req.body.discount_rate === ""
        ? 0
        : Number(req.body.discount_rate);
    if (!Number.isInteger(requestedCurrentQuantity) || requestedCurrentQuantity < 0 ||
        !Number.isInteger(initialQuantity) || initialQuantity < requestedCurrentQuantity) {
      throw httpError(400, "Stok batch tidak valid.");
    }
    const ageDays = await getHarvestAgeDays(connection, harvestDate);
    if (ageDays < 0) throw httpError(400, "Tanggal panen tidak boleh di masa depan.");
    if (ageDays >= 10 && ageDays <= 14 &&
        (!Number.isFinite(rawDiscountRate) || rawDiscountRate < 0 || rawDiscountRate > 100)) {
      throw httpError(400, "Diskon batch harus berada pada rentang 0–100%.");
    }
    const batchState = getBatchStateForAge(ageDays, rawDiscountRate);
    const currentQuantity = batchState.status === "EXPIRED" ? 0 : requestedCurrentQuantity;
    await connection.execute(
      `UPDATE egg_batches
       SET harvest_date = ?, current_quantity = ?, initial_quantity = ?, discount_rate = ?, status = ?
       WHERE batch_id = ?`,
      [harvestDate, currentQuantity, initialQuantity, batchState.discount_rate, batchState.status, batchId],
    );
    await syncEggProductBatches(connection, productId);
    await connection.commit();
    res.json({ message: "Batch diperbarui." });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
});

app.patch("/api/farmer/batches/:batchId", authenticate, requireRole("FARMER"), updateFarmerBatch);
app.put("/api/farmer/batches/:batchId", authenticate, requireRole("FARMER"), updateFarmerBatch);

app.post("/api/orders", authenticate, requireRole("BUYER"), asyncRoute(async (req, res) => {
  const farmId = Number(req.body.farm_id);
  const items = req.body.items;
  if (!Number.isInteger(farmId) || farmId < 1 || !Array.isArray(items) || items.length < 1 || items.length > 50) {
    throw httpError(400, "Peternakan dan item pesanan wajib dipilih.");
  }
  await syncEggBatchFreshness(pool);
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [farmRows] = await connection.execute("SELECT farm_id FROM farms WHERE farm_id = ?", [farmId]);
    if (!farmRows.length) throw httpError(404, "Peternakan tidak ditemukan.");

    const orderLines = [];
    const quantitiesByProduct = new Map();
    const quantitiesByBatch = new Map();
    for (const item of items) {
      const productId = Number(item.product_id);
      const quantity = Number(item.quantity);
      const batchId = item.batch_id == null ? null : Number(item.batch_id);
      if (!Number.isInteger(productId) || productId < 1 || !Number.isInteger(quantity) || quantity < 1 ||
          (batchId !== null && (!Number.isInteger(batchId) || batchId < 1))) {
        throw httpError(400, "Item pesanan tidak valid.");
      }
      const [productRows] = await connection.execute(
        `SELECT p.product_id, p.farm_id, p.category_id, p.price, p.stock_quantity
         FROM products p WHERE p.product_id = ? FOR UPDATE`, [productId]);
      const product = productRows[0];
      if (!product || product.farm_id !== farmId) throw httpError(400, "Semua item harus berasal dari peternakan yang sama.");
      const priorProductQuantity = quantitiesByProduct.get(productId) || 0;
      let unitPrice = Number(product.price);
      let batch = null;
      let priorBatchQuantity = 0;
      if (isEggCategory(product.category_id)) {
        if (batchId === null) throw httpError(400, "Batch panen wajib dipilih untuk produk telur.");
        const [batchRows] = await connection.execute(
          `SELECT batch_id, product_id, harvest_date, current_quantity, discount_rate,
             DATEDIFF(CURDATE(), harvest_date) AS age_days
           FROM egg_batches WHERE batch_id = ? AND product_id = ? FOR UPDATE`,
          [batchId, productId],
        );
        batch = batchRows[0];
        if (!batch) throw httpError(409, "Batch tidak ditemukan atau tidak lagi tersedia.", {
          code: "BATCH_UNAVAILABLE", product_id: productId, batch_id: batchId, available: 0,
        });
        priorBatchQuantity = quantitiesByBatch.get(batchId) || 0;
        const pricedBatch = getSellableBatch(batch, unitPrice);
        if (pricedBatch.status === "EXPIRED" || pricedBatch.status === "FUTURE") {
          throw httpError(409, "Batch telur ini tidak lagi dapat dipesan.");
        }
        unitPrice = pricedBatch.unit_price;
      } else if (batchId !== null) {
        throw httpError(400, "Unggas hidup tidak menggunakan batch telur.");
      }
      const stockCheck = validateRequestedStock({
        requested: quantity,
        productStock: product.stock_quantity,
        batchStock: batch?.current_quantity ?? null,
        priorProductQuantity,
        priorBatchQuantity,
      });
      if (!stockCheck.ok) {
        const code = stockCheck.code;
        throw httpError(409, `Stok tersisa ${stockCheck.available} untuk item ini.`, {
          code, product_id: productId, batch_id: batch?.batch_id ?? null,
          available: stockCheck.available, requested: quantity,
        });
      }
      quantitiesByProduct.set(productId, priorProductQuantity + quantity);
      if (batch) quantitiesByBatch.set(batch.batch_id, priorBatchQuantity + quantity);
      orderLines.push({ product, batch, quantity, unitPrice, subtotal: Number((unitPrice * quantity).toFixed(2)) });
    }

    const total = Number(orderLines.reduce((sum, line) => sum + line.subtotal, 0).toFixed(2));
    const [orderResult] = await connection.execute(
      "INSERT INTO orders (buyer_id, farm_id, total_amount, order_status) VALUES (?, ?, ?, 'PENDING')",
      [req.user.user_id, farmId, total],
    );
    for (const line of orderLines) {
      await connection.execute(
        "INSERT INTO order_items (order_id, product_id, batch_id, quantity, unit_price, subtotal) VALUES (?, ?, ?, ?, ?, ?)",
        [orderResult.insertId, line.product.product_id, line.batch?.batch_id ?? null, line.quantity, line.unitPrice, line.subtotal],
      );
      await connection.execute(
        "UPDATE products SET stock_quantity = stock_quantity - ? WHERE product_id = ?",
        [line.quantity, line.product.product_id],
      );
      if (line.batch) {
        await connection.execute(
          "UPDATE egg_batches SET current_quantity = current_quantity - ? WHERE batch_id = ?",
          [line.quantity, line.batch.batch_id],
        );
      }
    }
    await connection.commit();
    res.status(201).json({ order_id: orderResult.insertId, total_amount: total, order_status: "PENDING" });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}));

app.get("/api/orders", authenticate, asyncRoute(async (req, res) => {
  const [rows] = await pool.execute(
    `SELECT o.order_id, o.buyer_id, o.farm_id, o.total_amount, o.order_status, o.created_at,
      f.farm_name, u.full_name AS buyer_name
     FROM orders o JOIN farms f ON f.farm_id = o.farm_id
     JOIN users u ON u.user_id = o.buyer_id
     WHERE (? = 'BUYER' AND o.buyer_id = ?) OR
       (? = 'FARMER' AND f.user_id = ?)
     ORDER BY o.created_at DESC`,
    [req.user.role, req.user.user_id, req.user.role, req.user.user_id],
  );
  if (!rows.length) return res.json([]);
  const ids = rows.map((row) => row.order_id);
  const marks = ids.map(() => "?").join(",");
  const [items] = await pool.execute(
    `SELECT oi.order_id, oi.product_id, oi.batch_id, oi.quantity, oi.unit_price, oi.subtotal,
      p.product_name, b.harvest_date
     FROM order_items oi JOIN products p ON p.product_id = oi.product_id
     LEFT JOIN egg_batches b ON b.batch_id = oi.batch_id
     WHERE oi.order_id IN (${marks}) ORDER BY oi.item_id`, ids);
  const itemsByOrder = new Map();
  for (const item of items) {
    const list = itemsByOrder.get(item.order_id) || [];
    list.push(item);
    itemsByOrder.set(item.order_id, list);
  }
  res.json(rows.map((row) => ({ ...row, items: itemsByOrder.get(row.order_id) || [] })));
}));

app.patch("/api/orders/:orderId/status", authenticate, asyncRoute(async (req, res) => {
  const orderId = Number(req.params.orderId);
  const nextStatus = req.body.order_status;
  if (!Number.isInteger(orderId) || orderId < 1 || !["PAID", "DELIVERED", "CANCELLED"].includes(nextStatus)) {
    throw httpError(400, "ID atau status pesanan tidak valid.");
  }
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute(
      `SELECT o.order_id, o.buyer_id, o.farm_id, o.order_status, f.user_id AS farmer_user_id
       FROM orders o JOIN farms f ON f.farm_id = o.farm_id WHERE o.order_id = ? FOR UPDATE`, [orderId]);
    const order = rows[0];
    if (!order) throw httpError(404, "Pesanan tidak ditemukan.");
    const isBuyerCancellation = req.user.role === "BUYER" && nextStatus === "CANCELLED";
    if (!canTransitionOrder(req.user.role, req.user.user_id, order, nextStatus)) {
      throw httpError(403, "Transisi status tidak diizinkan untuk peran atau status pesanan ini.");
    }
    if (isBuyerCancellation) {
      const [items] = await connection.execute(
        `SELECT oi.product_id, oi.batch_id, oi.quantity, p.category_id
         FROM order_items oi JOIN products p ON p.product_id = oi.product_id
         WHERE oi.order_id = ? ORDER BY oi.product_id, oi.item_id`,
        [orderId],
      );
      const eggProductIds = new Set();
      for (const item of items) {
        if (isEggCategory(item.category_id)) {
          await connection.execute(
            "SELECT product_id FROM products WHERE product_id = ? FOR UPDATE",
            [item.product_id],
          );
          if (item.batch_id !== null) {
            await connection.execute(
              "UPDATE egg_batches SET current_quantity = current_quantity + ? WHERE batch_id = ? AND product_id = ?",
              [item.quantity, item.batch_id, item.product_id],
            );
          }
          eggProductIds.add(item.product_id);
        } else {
          await connection.execute(
            "UPDATE products SET stock_quantity = stock_quantity + ? WHERE product_id = ?",
            [item.quantity, item.product_id],
          );
        }
      }
      for (const productId of eggProductIds) await syncEggProductBatches(connection, productId);
    }
    await connection.execute("UPDATE orders SET order_status = ? WHERE order_id = ?", [nextStatus, orderId]);
    await connection.commit();
    res.json({ order_id: orderId, order_status: nextStatus });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}));

app.use((req, res) => res.status(404).json({ error: `Rute ${req.method} ${req.path} tidak ditemukan.` }));
app.use((error, _req, res, _next) => {
  console.error(error);
  res.status(error.status || 500).json({
    error: error.status ? error.message : "Terjadi kesalahan pada server.",
    ...(error.status ? error.details : {}),
  });
});

try {
  await syncEggBatchFreshness(pool);
} catch (error) {
  console.error("Sinkronisasi kesegaran batch telur saat startup gagal:", error);
}

const eggBatchSyncTimer = setInterval(() => {
  syncEggBatchFreshness(pool).catch((error) => {
    console.error("Sinkronisasi kesegaran batch telur berkala gagal:", error);
  });
}, 60 * 60 * 1000);
eggBatchSyncTimer.unref();

app.listen(port, () => {
  console.log(`KampungEgg Finder API berjalan di http://localhost:${port}`);
});
