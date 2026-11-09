/**
 * Local development only: open the admin panel without an editor account.
 * `next dev` sets NODE_ENV=development; every `next build` (and Vercel) sets
 * "production", so this is always false on the live site. The panel opens in
 * read-only demo mode: nothing is written to the database.
 */
export const DEV_ADMIN_BYPASS = process.env.NODE_ENV === "development";
