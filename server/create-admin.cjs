
require("dotenv").config({ path: ".env.local" });

const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const readline = require("readline");
const { Pool } = require("pg");

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL
    ? { rejectUnauthorized: false }
    : undefined,
});

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

function ask(question) {
  return new Promise((resolve) => {
    rl.question(question, resolve);
  });
}

async function main() {
  try {
    const name = (await ask("Admin full name: ")).trim();
    const email = (await ask("Admin email: ")).trim().toLowerCase();
    const password = await ask("Admin password (hidden input not enabled): ");

    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error("Please provide a valid name and email.");
    }

    if (
      password.length < 10 ||
      !/[A-Z]/.test(password) ||
      !/[0-9]/.test(password) ||
      !/[^A-Za-z0-9\s]/.test(password) ||
      /\s/.test(password)
    ) {
      throw new Error(
        "Password must be at least 10 characters and include an uppercase letter, a number, and a special character, with no spaces."
      );
    }

    const existing = await pool.query(
      `SELECT "id", "role" FROM public."User"
       WHERE LOWER("email") = $1 LIMIT 1`,
      [email]
    );

    if (existing.rows.length > 0) {
      throw new Error(
        `An account with this email already exists. Existing role: ${existing.rows[0].role}. No changes were made.`
      );
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const id = crypto.randomUUID();

    await pool.query(
      `INSERT INTO public."User"
        ("id", "name", "email", "passwordHash", "role",
         "isActive", "createdAt", "updatedAt")
       VALUES ($1, $2, $3, $4, 'ADMIN', TRUE, NOW(), NOW())`,
      [id, name, email, passwordHash]
    );

    console.log(`Admin account created successfully for ${email}.`);
  } finally {
    rl.close();
    await pool.end();
  }
}

main().catch((error) => {
  console.error("Admin setup failed:", error.message);
  process.exitCode = 1;
});
