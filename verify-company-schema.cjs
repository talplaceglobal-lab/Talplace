require("dotenv").config({ path: ".env.local" });

const { Pool } = require("pg");

const pool = new Pool({
  connectionString: process.env.DIRECT_URL,
  ssl: { rejectUnauthorized: false },
});

async function main() {
  try {
    const tables = await pool.query(`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
        AND table_name IN ('Company', 'CompanyMember', 'CompanyDocument')
      ORDER BY table_name;
    `);

    console.log("\n===== COMPANY TABLES =====");
    console.table(tables.rows);

    const columns = await pool.query(`
      SELECT table_name, column_name, data_type, is_nullable
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name IN ('Company', 'CompanyMember', 'CompanyDocument')
      ORDER BY table_name, ordinal_position;
    `);

    console.log("\n===== COMPANY TABLE COLUMNS =====");
    console.table(columns.rows);

    const foreignKeys = await pool.query(`
      SELECT
        tc.table_name,
        kcu.column_name,
        ccu.table_name AS referenced_table,
        ccu.column_name AS referenced_column,
        rc.delete_rule
      FROM information_schema.table_constraints tc
      JOIN information_schema.key_column_usage kcu
        ON tc.constraint_name = kcu.constraint_name
       AND tc.constraint_schema = kcu.constraint_schema
      JOIN information_schema.constraint_column_usage ccu
        ON tc.constraint_name = ccu.constraint_name
       AND tc.constraint_schema = ccu.constraint_schema
      JOIN information_schema.referential_constraints rc
        ON tc.constraint_name = rc.constraint_name
       AND tc.constraint_schema = rc.constraint_schema
      WHERE tc.constraint_type = 'FOREIGN KEY'
        AND tc.table_schema = 'public'
        AND tc.table_name IN ('Company', 'CompanyMember', 'CompanyDocument')
      ORDER BY tc.table_name, kcu.column_name;
    `);

    console.log("\n===== COMPANY FOREIGN KEYS =====");
    console.table(foreignKeys.rows);

    const enums = await pool.query(`
      SELECT t.typname AS enum_name, e.enumlabel AS enum_value
      FROM pg_type t
      JOIN pg_enum e ON t.oid = e.enumtypid
      JOIN pg_namespace n ON n.oid = t.typnamespace
      WHERE n.nspname = 'public'
        AND t.typname IN (
          'CompanyStatus',
          'CompanyMemberRole',
          'CompanyDocumentType'
        )
      ORDER BY t.typname, e.enumsortorder;
    `);

    console.log("\n===== COMPANY ENUMS =====");
    console.table(enums.rows);

    if (tables.rows.length !== 3) {
      throw new Error("Expected all three company tables to exist.");
    }

    console.log("\nSUCCESS: All three company tables were found.");
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  console.error("\nVERIFICATION FAILED:", error.message);
  process.exitCode = 1;
});
