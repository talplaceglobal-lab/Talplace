require("dotenv").config({ path: ".env.local" });

const { Pool } = require("pg");

(async () => {
  const pool = new Pool({
    connectionString: process.env.DIRECT_URL,
    ssl: { rejectUnauthorized: false }
  });

  try {
    const result = await pool.query(`
      SELECT
        migration_name,
        started_at,
        finished_at,
        rolled_back_at,
        logs
      FROM "_prisma_migrations"
      ORDER BY started_at
    `);

    console.log("\n===== NEON MIGRATION HISTORY =====");
    console.table(result.rows.map(row => ({
      migration_name: row.migration_name,
      started_at: row.started_at,
      finished_at: row.finished_at,
      rolled_back_at: row.rolled_back_at,
      logs: row.logs
    })));
  } catch (error) {
    console.error("Inspection failed:", error.message);
  } finally {
    await pool.end();
  }
})();
