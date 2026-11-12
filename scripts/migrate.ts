/**
 * Runs the SQL files in supabase/migrations/ that this database hasn't had yet.
 *
 *   npm run db:migrate                     apply pending migrations
 *   npm run db:migrate -- --status         list applied / pending, change nothing
 *   npm run db:migrate -- --baseline 006   record 002…006 as already applied (run by hand earlier)
 *
 * Needs DATABASE_URL (Supabase → Connect → connection string) in .env.local only.
 * It is a full-access secret: never commit it or put it in Vercel / GitHub.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { Client } from "pg";

const DIR = join(process.cwd(), "supabase", "migrations");
const args = process.argv.slice(2);
const statusOnly = args.includes("--status");
const baselineAt = args.includes("--baseline") ? args[args.indexOf("--baseline") + 1] : null;

const url = process.env.DATABASE_URL?.trim() ?? "";
if (!url) {
  console.error("DATABASE_URL is not set. Add it to .env.local (Supabase → Connect → connection string).");
  process.exit(1);
}

const files = readdirSync(DIR)
  .filter((f) => /^\d+_.+\.sql$/.test(f))
  .sort();

// Supabase only accepts TLS connections.
const db = new Client({ connectionString: url, ssl: { rejectUnauthorized: false } });

// tsx runs this file as CommonJS, so no top-level await.
async function main() {
  try {
    await db.connect();
  } catch (e) {
    // Print the reason only: the connection string holds the password.
    console.error("Could not connect to the database:", (e as Error).message.replace(url, "<DATABASE_URL>"));
    process.exitCode = 1;
    return;
  }

  try {
    // Kept outside "public" so the website's API can't see it.
    await db.query(`
      create schema if not exists ops;
      revoke all on schema ops from public, anon, authenticated;
      create table if not exists ops.schema_migrations (
        name text primary key,
        applied_at timestamptz not null default now()
      );`);
    const done = new Set((await db.query<{ name: string }>("select name from ops.schema_migrations")).rows.map((r) => r.name));

    if (baselineAt) {
      const upTo = files.filter((f) => f.split("_")[0] <= baselineAt);
      if (!upTo.length) throw new Error(`No migration numbered ${baselineAt} or lower.`);
      for (const f of upTo) await db.query("insert into ops.schema_migrations (name) values ($1) on conflict do nothing", [f]);
      console.log(`Recorded as already applied: ${upTo.join(", ")}`);
      upTo.forEach((f) => done.add(f));
    }

    const pending = files.filter((f) => !done.has(f));
    for (const f of files) console.log(`${done.has(f) ? "✔ applied " : "· pending "} ${f}`);
    if (statusOnly || !pending.length) {
      if (!pending.length) console.log("Database is up to date.");
      return;
    }

    for (const f of pending) {
      const sql = readFileSync(join(DIR, f), "utf8");
      // One transaction per file: a failing migration leaves nothing half-done.
      await db.query("begin");
      try {
        await db.query(sql);
        await db.query("insert into ops.schema_migrations (name) values ($1)", [f]);
        await db.query("commit");
        console.log(`✔ ran ${f}`);
      } catch (e) {
        await db.query("rollback");
        throw new Error(`${f} failed and was rolled back: ${(e as Error).message}`);
      }
    }
    // Let the website's API see new columns straight away.
    await db.query("notify pgrst, 'reload schema'");
    console.log("Done.");
  } catch (e) {
    console.error((e as Error).message);
    process.exitCode = 1;
  } finally {
    await db.end();
  }
}

void main();
