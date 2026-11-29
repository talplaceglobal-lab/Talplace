
require("dotenv").config({ path: ".env.local" });

const { Client } = require("pg");

async function main() {
  const connectionString = process.env.DIRECT_URL;

  if (!connectionString) {
    throw new Error("DIRECT_URL was not found in .env.local");
  }

  const client = new Client({
    connectionString,
    ssl: { rejectUnauthorized: false },
  });

  await client.connect();

  try {
    const propertyColumns = await client.query(`
      SELECT column_name, data_type, column_default
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = 'Property'
      ORDER BY ordinal_position
    `);

    console.log("\\nProperty columns:");
    console.table(propertyColumns.rows);

    const resetIndexes = await client.query(`
      SELECT indexname, indexdef
      FROM pg_indexes
      WHERE schemaname = 'public'
        AND tablename = 'password_reset_tokens'
      ORDER BY indexname
    `);

    console.log("\\nPassword reset indexes:");
    console.table(resetIndexes.rows);

    const resetForeignKeys = await client.query(`
      SELECT conname, pg_get_constraintdef(oid) AS definition
      FROM pg_constraint
      WHERE conrelid = 'public.password_reset_tokens'::regclass
        AND contype = 'f'
    `);

    console.log("\\nPassword reset foreign keys:");
    console.table(resetForeignKeys.rows);
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
