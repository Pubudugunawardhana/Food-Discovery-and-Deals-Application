"use client";

import { createContext, useContext, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, ArrowLeft, Check, KeyRound, Loader2, Lock, Mail, Trash2, UserRound } from "lucide-react";
import { useApp } from "@/lib/store";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { cn } from "@/lib/format";
import { AuthField, AuthMessage, StrengthMeter } from "../auth/AuthShell";
import { ConfirmDialog } from "../ConfirmDialog";

const MIN_PASSWORD = 8;

/** "Manage your profile": name, password and deleting the account. */
export function AccountView() {
  const { user, authReady, lang, needsLogin } = useApp();
  const si = lang === "si";
  const router = useRouter();
  // Set while deleting, so the "not signed in" redirect below does not send them to /login.
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    if (needsLogin && !leaving) router.replace("/login?next=/profile");
  }, [needsLogin, leaving, router]);

  if (!authReady || !user) {
    return (
      <div className="flex h-[50vh] items-center justify-center text-cocoa-300">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5 px-4 py-8 sm:px-6 sm:py-10">
      <Link href="/" className="inline-flex items-center gap-1.5 text-sm font-bold text-cocoa-500 hover:text-cocoa">
        <ArrowLeft className="h-4 w-4" /> {si ? "දීමනා වෙත" : "Back to deals"}
      </Link>

      <header className="flex items-center gap-4">
        <div className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-gradient-to-br from-deal-amber to-deal-red font-display text-3xl text-white shadow-badge ring-4 ring-deal-orange/20">
          {user.name.slice(0, 1).toUpperCase()}
        </div>
        <div className="min-w-0">
          <h1 className="truncate font-display text-3xl tracking-tight text-cocoa">{si ? "ඔබේ profile එක" : "Your profile"}</h1>
          <p className="truncate text-sm text-cocoa-500">{user.email}</p>
        </div>
      </header>

      <ProfileSettings si={si} onDeleting={() => setLeaving(true)} />
    </div>
  );
}

/** Smaller cards when shown inside the header account panel. */
const Compact = createContext(false);

/** Name, password and delete-account cards; used on /profile and in the header panel. */
export function ProfileSettings({ si, compact = false, onDeleting }: { si: boolean; compact?: boolean; onDeleting?: () => void }) {
  return (
    <Compact.Provider value={compact}>
      <div className={compact ? "space-y-2" : "space-y-5"}>
        <NameCard si={si} />
        <PasswordCard si={si} />
        <DeleteCard si={si} onDeleting={onDeleting ?? (() => {})} />
      </div>
    </Compact.Provider>
  );
}

function Card({ icon, title, sub, children, danger }: { icon: React.ReactNode; title: string; sub?: string; children: React.ReactNode; danger?: boolean }) {
  const compact = useContext(Compact);
  return (
    <section
      className={cn(
        "rounded-3xl bg-surface",
        compact ? "p-4" : "p-5 shadow-card ring-1 sm:p-6",
        !compact && (danger ? "ring-deal-red/20" : "ring-cocoa/5"),
      )}
    >
      <div className={cn("flex items-start gap-3", compact ? "mb-4" : "mb-5")}>
        <span className={cn("grid h-10 w-10 shrink-0 place-items-center rounded-xl", danger ? "bg-deal-red/10 text-deal-red" : "bg-cream-200 text-deal-red")}>{icon}</span>
        <div>
          <h2 className="font-display text-lg tracking-tight text-cocoa">{title}</h2>
          {sub && <p className="text-sm text-cocoa-500">{sub}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

function SaveButton({ busy, disabled, done, children }: { busy: boolean; disabled?: boolean; done?: boolean; children: React.ReactNode }) {
  return (
    <button
      disabled={busy || disabled}
      className="flex h-11 items-center justify-center gap-2 rounded-2xl bg-deal-red px-6 text-sm font-extrabold text-white shadow-badge transition hover:brightness-105 disabled:pointer-events-none disabled:opacity-50"
    >
      {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : done ? <Check className="h-4 w-4" strokeWidth={3} /> : null}
      {children}
    </button>
  );
}

/* ---------------- Name ---------------- */
function NameCard({ si }: { si: boolean }) {
  const { user, updateName } = useApp();
  const [name, setName] = useState(user?.name ?? "");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const changed = name.trim() && name.trim() !== user?.name;
  // The saved name arrives a moment after sign-in; show it once it does.
  useEffect(() => setName(user?.name ?? ""), [user?.name]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!changed) return;
    setBusy(true);
    const err = await updateName(name.trim().slice(0, 60));
    setBusy(false);
    setMsg(err ? { kind: "error", text: err } : { kind: "ok", text: si ? "✓ නම save කළා." : "✓ Name saved." });
  };

  return (
    <Card icon={<UserRound className="h-5 w-5" />} title={si ? "නම" : "Name"} sub={si ? "අපි ඔබට කතා කරන නම." : "How we greet you on the site."}>
      <form onSubmit={save} className="space-y-4">
        <AuthField icon={<UserRound />} label={si ? "ඔබේ නම" : "Your name"} value={name} onChange={(v) => (setName(v), setMsg(null))} maxLength={60} autoComplete="name" />
        <AuthField icon={<Mail />} label="Email" value={user?.email ?? ""} onChange={() => {}} disabled readOnly />
        {msg && <AuthMessage kind={msg.kind}>{msg.text}</AuthMessage>}
        <SaveButton busy={busy} disabled={!changed}>
          {si ? "නම save කරන්න" : "Save name"}
        </SaveButton>
      </form>
    </Card>
  );
}

/* ---------------- Password ---------------- */
function PasswordCard({ si }: { si: boolean }) {
  const { user } = useApp();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const mismatch = confirm.length > 0 && confirm !== next;
  const sameAsOld = next.length > 0 && next === current;
  const canSubmit = !!current && next.length >= MIN_PASSWORD && next === confirm && !sameAsOld;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const sb = getBrowserSupabase();
    if (!sb || !user || !canSubmit) return;
    setBusy(true);
    setMsg(null);
    // Check the current password first so a borrowed, unlocked phone can't change it.
    const check = await sb.auth.signInWithPassword({ email: user.email, password: current });
    if (check.error) {
      setBusy(false);
      return setMsg({ kind: "error", text: si ? "දැනට තියෙන මුරපදය වැරදියි." : "Your current password is wrong." });
    }
    const { error } = await sb.auth.updateUser({ password: next });
    setBusy(false);
    if (error) return setMsg({ kind: "error", text: error.message });
    setCurrent("");
    setNext("");
    setConfirm("");
    setMsg({ kind: "ok", text: si ? "✓ මුරපදය වෙනස් කළා." : "✓ Password changed." });
  };

  return (
    <Card icon={<KeyRound className="h-5 w-5" />} title={si ? "මුරපදය" : "Password"} sub={si ? "අවම අකුරු 8ක්." : "At least 8 characters."}>
      <form onSubmit={save} className="space-y-4" noValidate>
        <AuthField icon={<Lock />} label={si ? "දැනට තියෙන මුරපදය" : "Current password"} type="password" value={current} onChange={(v) => (setCurrent(v), setMsg(null))} autoComplete="current-password" />
        <AuthField
          icon={<Lock />}
          label={si ? "අලුත් මුරපදය" : "New password"}
          type="password"
          value={next}
          onChange={(v) => (setNext(v), setMsg(null))}
          autoComplete="new-password"
          invalid={(next.length > 0 && next.length < MIN_PASSWORD) || sameAsOld}
          hint={
            sameAsOld ? (
              <span className="font-bold text-deal-red">{si ? "අලුත් මුරපදය පරණ එකට වෙනස් වෙන්න ඕනේ." : "Pick a password different from the current one."}</span>
            ) : (
              <StrengthMeter password={next} si={si} />
            )
          }
        />
        <AuthField
          icon={<Lock />}
          label={si ? "අලුත් මුරපදය නැවත" : "Confirm new password"}
          type="password"
          value={confirm}
          onChange={(v) => (setConfirm(v), setMsg(null))}
          autoComplete="new-password"
          invalid={mismatch}
          hint={
            mismatch ? (
              <span className="font-bold text-deal-red">{si ? "මුරපද දෙක සමාන නැහැ." : "Passwords don't match."}</span>
            ) : confirm && confirm === next ? (
              <span className="font-bold text-deal-green">✓ {si ? "මුරපද සමානයි" : "Passwords match"}</span>
            ) : undefined
          }
        />
        {msg && <AuthMessage kind={msg.kind}>{msg.text}</AuthMessage>}
        <div className="flex flex-wrap items-center gap-4">
          <SaveButton busy={busy} disabled={!canSubmit}>
            {si ? "මුරපදය වෙනස් කරන්න" : "Change password"}
          </SaveButton>
          <Link href="/login?mode=forgot" className="text-xs font-bold text-deal-red hover:underline">
            {si ? "දැනට තියෙන මුරපදය අමතකද?" : "Forgot your current password?"}
          </Link>
        </div>
      </form>
    </Card>
  );
}

/* ---------------- Delete account ---------------- */
function DeleteCard({ si, onDeleting }: { si: boolean; onDeleting: () => void }) {
  const { signOut } = useApp();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [error, setError] = useState<string | null>(null);
  const WORD = "DELETE";

  const remove = async () => {
    const sb = getBrowserSupabase();
    if (!sb) return;
    setError(null);
    const { error } = await sb.rpc("delete_my_account");
    if (error) {
      setError(
        /delete_my_account|function/i.test(error.message)
          ? si
            ? "Account delete කිරීම තවම සක්‍රිය කර නැහැ."
            : "Deleting accounts isn't switched on yet. Please try again later."
          : error.message,
      );
      return;
    }
    onDeleting();
    setOpen(false);
    await signOut();
    router.replace("/");
  };

  return (
    <Card
      danger
      icon={<Trash2 className="h-5 w-5" />}
      title={si ? "Account එක delete කරන්න" : "Delete account"}
      sub={
        si
          ? "ඔබේ account එක, කාඩ්පත් සහ සුරැකි දීමනා සදහටම මැකෙනවා."
          : "Permanently removes your account, your cards and your saved deals. This can't be undone."
      }
    >
      <button
        onClick={() => {
          setTyped("");
          setError(null);
          setOpen(true);
        }}
        className="flex h-11 items-center gap-2 rounded-2xl bg-deal-red/10 px-5 text-sm font-extrabold text-deal-red transition hover:bg-deal-red hover:text-white"
      >
        <Trash2 className="h-4 w-4" /> {si ? "Account එක delete කරන්න" : "Delete my account"}
      </button>

      <ConfirmDialog
        open={open}
        icon={<AlertTriangle className="h-6 w-6" />}
        title={si ? "Account එක delete කරන්නද?" : "Delete your account?"}
        message={
          si
            ? "මෙය ආපසු හරවන්න බැහැ. ඔබේ කාඩ්පත් සහ සුරැකි දීමනා සියල්ල මැකෙනවා."
            : "This can't be undone. Your cards and saved deals will be deleted for good."
        }
        cancelLabel={si ? "නැහැ" : "Cancel"}
        confirmLabel={si ? "Delete" : "Delete"}
        confirmDisabled={typed.trim().toUpperCase() !== WORD}
        onCancel={() => setOpen(false)}
        onConfirm={remove}
      >
        <label className="block">
          <span className="mb-1.5 block text-xs font-bold text-cocoa-700">
            {si ? <>තහවුරු කරන්න <b className="text-deal-red">{WORD}</b> කියලා type කරන්න</> : <>Type <b className="text-deal-red">{WORD}</b> to confirm</>}
          </span>
          <input
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            autoComplete="off"
            aria-label={`Type ${WORD} to confirm`}
            className="h-11 w-full rounded-2xl bg-cream-100 px-4 text-sm font-bold tracking-widest text-cocoa outline-none ring-1 ring-cocoa/10 focus:ring-2 focus:ring-deal-red"
          />
        </label>
        {error && (
          <div className="mt-3">
            <AuthMessage kind="error">{error}</AuthMessage>
          </div>
        )}
      </ConfirmDialog>
    </Card>
  );
}
