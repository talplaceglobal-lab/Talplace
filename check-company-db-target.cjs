require("dotenv").config({ path: ".env.local" });

for (const key of ["DATABASE_URL", "DIRECT_URL"]) {
  const value = process.env[key];

  if (!value) {
    console.log(`${key}: MISSING`);
    continue;
  }

  try {
    const url = new URL(value);
    console.log(`${key}:`);
    console.log("  Host:", url.hostname);
    console.log("  Database:", url.pathname.replace(/^\//, ""));
  } catch {
    console.log(`${key}: INVALID URL`);
  }
}
