"use client";

import { useRef, useState } from "react";
import { Lock, X } from "lucide-react";
import type { T } from "./labels";
import { VerifyCard } from "./verify-card";

/**
 * The sign-in for the full report as a modal (owner, 4 Dec 2026): the button over the blurred findings
 * opens it, and inside is the same flow as before, `VerifyCard` (email code, verify the domain, open the
 * report). A native `<dialog>`: focus stays inside, Escape and the backdrop close it. The card mounts only
 * while it is open, so its session check runs when the visitor asks to sign in.
 */
export function SignInDialog({
  t,
  domain,
  testId,
  contactHref,
}: {
  t: T;
  domain: string;
  testId: string;
  contactHref: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const show = () => {
    setOpen(true);
    ref.current?.showModal();
  };
  const close = () => ref.current?.close();
  return (
    <>
      <button
        type="button"
        className="btn-primary"
        aria-haspopup="dialog"
        onClick={show}
      >
        <Lock className="size-4" aria-hidden="true" />
        {t("loginFull")}
      </button>
      <dialog
        ref={ref}
        aria-label={t("verifyTitle", { domain })}
        onClose={() => setOpen(false)}
        // A click on the backdrop lands on the dialog itself, never on its content.
        onClick={(e) => e.target === e.currentTarget && close()}
        className="m-auto w-[calc(100%-2rem)] max-w-2xl rounded-2xl border border-line bg-card p-0 text-ink shadow-xl backdrop:bg-ink/40"
      >
        <div className="relative p-6 max-md:p-5 [&_h4]:pr-10">
          <button
            type="button"
            onClick={close}
            aria-label={t("close")}
            className="absolute top-4 right-4 grid size-9 cursor-pointer place-items-center rounded-full text-muted hover:bg-surface-1 hover:text-ink"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
          {open && (
            <VerifyCard
              t={t}
              domain={domain}
              testId={testId}
              contactHref={contactHref}
            />
          )}
        </div>
      </dialog>
    </>
  );
}
