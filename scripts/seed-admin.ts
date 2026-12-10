import fs from "node:fs";
import path from "node:path";
import { getDb } from "../src/db";
import { seedPlatformDatabase } from "../src/lib/seed-core";

function loadLocalEnvFiles() {
  for (const filename of [".env.local", ".env"]) {
    const full = path.resolve(process.cwd(), filename);
    if (!fs.existsSync(full)) continue;
    const content = fs.readFileSync(full, "utf8");
    for (const line of content.split("\n")) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eqIdx = trimmed.indexOf("=");
      if (eqIdx === -1) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      let val = trimmed.slice(eqIdx + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      if (!process.env[key]) {
        process.env[key] = val;
      }
    }
  }
}

function main() {
  loadLocalEnvFiles();

  const db = getDb();
  let result;
  try {
    result = seedPlatformDatabase(db, { requireAdminCredentials: true });
  } catch (err) {
    console.error("FATAL:", err instanceof Error ? err.message : err);
    process.exit(1);
  }

  console.log(
    `[seed] Founder account ready: ${result.founderEmail} (scrypt hashed)`
  );
  console.log(
    `[seed] TERMINUS v0.6.0 artifacts hashed -> VSIX=${result.vsixSha256.slice(0, 12)}... TGZ=${result.tgzSha256.slice(0, 12)}...`
  );
  console.log(
    `[seed] Complete: 2 products, ${result.releasesCount} verified TERMINUS v0.6.0 artifacts, ${result.docsCount} doc pages, ${result.postsCount} published build logs.`
  );
}

main();
