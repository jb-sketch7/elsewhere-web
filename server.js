const express = require("express");
const path = require("path");
const { Pool } = require("pg");

const app = express();
const PORT = process.env.PORT || 10000;
const pool = new Pool({
  host: process.env.DATABASE_HOST,
  port: Number(process.env.DATABASE_PORT || 5432),
  database: process.env.DATABASE_NAME,
  user: process.env.DATABASE_USER,
  password: process.env.DATABASE_PASSWORD,
  ssl: { rejectUnauthorized: false },
  max: 5
});

app.disable("x-powered-by");
app.use(express.json({ limit: "32kb" }));

const validId = (value) => /^[a-zA-Z0-9_-]{8,80}$/.test(value);
const cleanAlias = (value) => String(value || "VISITOR").trim().replace(/[<>\u0000-\u001f]/g, "").slice(0, 20) || "VISITOR";

async function initializeDatabase() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS players (
      player_id VARCHAR(80) PRIMARY KEY,
      alias VARCHAR(20) NOT NULL DEFAULT 'VISITOR',
      solved_cases INTEGER[] NOT NULL DEFAULT '{}',
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
}

app.get("/health", async (_req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ ok: true, service: "THE UNKNOWN API", database: "connected" });
  } catch (_error) {
    res.status(503).json({ ok: false, service: "THE UNKNOWN API", database: "disconnected" });
  }
});

app.get("/api/profile/:playerId", async (req, res) => {
  const { playerId } = req.params;
  if (!validId(playerId)) return res.status(400).json({ error: "invalid_player_id" });
  try {
    const result = await pool.query(
      "SELECT player_id, alias, solved_cases, updated_at FROM players WHERE player_id = $1",
      [playerId]
    );
    if (!result.rowCount) return res.json({ playerId, alias: "VISITOR", solved: [] });
    const row = result.rows[0];
    res.json({ playerId: row.player_id, alias: row.alias, solved: row.solved_cases, updatedAt: row.updated_at });
  } catch (_error) {
    res.status(500).json({ error: "database_error" });
  }
});

app.put("/api/profile/:playerId", async (req, res) => {
  const { playerId } = req.params;
  if (!validId(playerId)) return res.status(400).json({ error: "invalid_player_id" });
  const alias = cleanAlias(req.body?.alias);
  const solved = Array.isArray(req.body?.solved)
    ? [...new Set(req.body.solved.map(Number).filter((n) => Number.isInteger(n) && n >= 1 && n <= 5))].sort((a,b) => a-b)
    : [];
  try {
    const result = await pool.query(
      `INSERT INTO players (player_id, alias, solved_cases, updated_at)
       VALUES ($1, $2, $3, NOW())
       ON CONFLICT (player_id) DO UPDATE SET
         alias = EXCLUDED.alias,
         solved_cases = EXCLUDED.solved_cases,
         updated_at = NOW()
       RETURNING player_id, alias, solved_cases, updated_at`,
      [playerId, alias, solved]
    );
    const row = result.rows[0];
    res.json({ ok: true, playerId: row.player_id, alias: row.alias, solved: row.solved_cases, updatedAt: row.updated_at });
  } catch (_error) {
    res.status(500).json({ error: "database_error" });
  }
});

app.get("/api/leaderboard", async (_req, res) => {
  try {
    const result = await pool.query(
      `SELECT alias, cardinality(solved_cases) AS solved,
              updated_at AS "updatedAt"
       FROM players
       ORDER BY cardinality(solved_cases) DESC, updated_at ASC
       LIMIT 50`
    );
    res.json({ players: result.rows });
  } catch (_error) {
    res.status(500).json({ error: "database_error" });
  }
});

app.get("/", (_req, res) => res.sendFile(path.join(__dirname, "index.html")));
app.get("/index.html", (_req, res) => res.sendFile(path.join(__dirname, "index.html")));

initializeDatabase()
  .then(() => app.listen(PORT, "0.0.0.0", () => console.log(`THE UNKNOWN API listening on ${PORT}`)))
  .catch((error) => {
    console.error("Database initialization failed:", {
      name: error?.name || "unknown",
      code: error?.code || "none",
      message: String(error?.message || error || "no_message"),
      host: process.env.DATABASE_HOST || "missing",
      port: process.env.DATABASE_PORT || "missing",
      databaseConfigured: Boolean(process.env.DATABASE_NAME),
      userConfigured: Boolean(process.env.DATABASE_USER),
      passwordConfigured: Boolean(process.env.DATABASE_PASSWORD)
    });
    process.exit(1);
  });
