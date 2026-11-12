"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

/**
 * Small centred "are you sure?" dialog. Rendered into <body> so it covers the
 * whole page (the sticky header's backdrop blur would otherwise trap it).
 */
export function ConfirmDialog({
  open,
  icon,
  title,
  message,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
  confirmDisabled,
  children,
}: {
  open: boolean;
  icon?: React.ReactNode;
  title: string;
  message?: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
  /** Keep the confirm button off until e.g. a typed check passes. */
  confirmDisabled?: boolean;
  /** Extra content under the message (inputs, errors). */
  children?: React.ReactNode;
}) {
  const [busy, setBusy] = useState(false);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const cancel = useRef(onCancel);
  cancel.current = onCancel;

  useEffect(() => {
    if (!open) return;
    setBusy(false);
    cancelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && cancel.current();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    // data-keep-menu: clicks in here must not close the header account panel behind it.
    <div data-keep-menu className="fixed inset-0 z-[100] grid place-items-center p-4">
      <div className="absolute inset-0 animate-fade bg-night/50 backdrop-blur-sm" onClick={onCancel} />
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        className="relative w-full max-w-sm animate-pop rounded-[1.75rem] bg-surface p-6 text-center shadow-2xl ring-1 ring-cocoa/10"
      >
        {icon && <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-deal-red/10 text-deal-red">{icon}</div>}
        <h2 id="confirm-title" className="font-display text-xl tracking-tight text-cocoa">
          {title}
        </h2>
        {message && <p className="mt-2 text-sm text-cocoa-500">{message}</p>}
        {children && <div className="mt-4 text-left">{children}</div>}
        <div className="mt-6 grid grid-cols-2 gap-2.5">
          <button
            ref={cancelRef}
            onClick={onCancel}
            className="h-12 rounded-2xl bg-cream-200 text-sm font-extrabold text-cocoa transition hover:bg-cream-300"
          >
            {cancelLabel}
          </button>
          <button
            disabled={busy || confirmDisabled}
            onClick={async () => {
              setBusy(true);
              try {
                await onConfirm();
              } finally {
                setBusy(false);
              }
            }}
            className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-deal-red text-sm font-extrabold text-white shadow-badge transition hover:brightness-105 disabled:opacity-60"
          >
            {busy && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

/** The log-out confirmation, shared by the header panel and the profile page. */
export function LogOutConfirm({
  open,
  si,
  icon,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  si: boolean;
  icon: React.ReactNode;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
}) {
  return (
    <ConfirmDialog
      open={open}
      icon={icon}
      title={si ? "ලොග් අවුට් වෙන්නද?" : "Log out?"}
      message={
        si
          ? "ඔබේ කාඩ්පත් සහ සුරැකි දීමනා account එකේ තියෙනවා. ආයේ ලොග් වුණාම ඒවා ලැබෙනවා."
          : "Your cards and saved deals stay safe in your account — they'll be back when you log in again."
      }
      cancelLabel={si ? "නැහැ" : "Cancel"}
      confirmLabel={si ? "ලොග් අවුට්" : "Log out"}
      onConfirm={onConfirm}
      onCancel={onCancel}
    />
  );
}
