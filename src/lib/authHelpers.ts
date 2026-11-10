/**
 * Editors can sign in with a short username: "admin" → admin@offergiraffe.lk.
 * Anything with an "@" is used as the email as-is. Override the domain with
 * NEXT_PUBLIC_ADMIN_EMAIL_DOMAIN.
 */
const USERNAME_DOMAIN = process.env.NEXT_PUBLIC_ADMIN_EMAIL_DOMAIN || "offergiraffe.lk";
export const toEmail = (login: string) => {
  const v = login.trim().toLowerCase();
  return v.includes("@") ? v : `${v}@${USERNAME_DOMAIN}`;
};

/** Only allow a same-site path after sign-in (no "//evil.com" or "/\evil.com"). */
export const safeNext = (raw: string | null | undefined, fallback = "/") => (raw && /^\/(?![/\\])/.test(raw) ? raw : fallback);

export const isEditorRole = (role: string | null | undefined) => role === "editor" || role === "admin";
