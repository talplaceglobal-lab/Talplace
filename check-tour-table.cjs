
require("dotenv").config({ path: ".env.local" });

const { Pool } = require("pg");

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

async function checkTables() {
  try {
    const result = await pool.query(`
      SELECT
        to_regclass('public."PropertyVirtualTour"') AS tour_table,
        to_regclass('public."PropertyTourPin"') AS pin_table,
        to_regclass('public."PropertyTourSession"') AS session_table
    `);

    console.log("VIRTUAL TOUR TABLE CHECK:", result.rows[0]);
  } catch (error) {
    console.error("CHECK FAILED:", error.message);
  } finally {
    await pool.end();
  }
}

checkTables();
