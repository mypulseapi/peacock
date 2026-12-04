"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  RESEND_SECONDS,
  VerifyError,
  sendCode,
  signInWithCode,
} from "@/lib/store-verify";
import { CodeBoxes } from "./code-boxes";
import type { T } from "./labels";
import { Alert, Spinner, linkButton } from "./verify-parts";

/**
 * Signing in with an emailed code, the parts the guest sign-in modal (`sign-in-dialog.tsx`) is made of:
 * the email, the code, and the portal for a two-factor account. Proving the store is the portal's.
 * Text arrives as `t`, from the page's labels.
 */

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** The label for each refusal a call can meet; anything else gets `verifyFailed`. */
const SEND_ERRORS: Record<string, string> = {
  TOO_MANY_REQUESTS: "verifyTooManyCodes",
  INVALID_EMAIL: "verifyEmailInvalid",
};
const SIGN_IN_ERRORS: Record<string, string> = {
  INVALID_OTP: "verifyCodeWrong",
  OTP_EXPIRED: "verifyCodeExpired",
  TOO_MANY_ATTEMPTS: "verifyCodeTries",
};
/** The label to show and its values: `n` is the minutes to wait when the service says so. */
interface Problem {
  key: string;
  vars?: { n: number };
}
/** The label for one minute, where the sentence changes. */
const ONE_MINUTE: Record<string, string> = {
  verifyTooManyCodes: "verifyTooManyCodesOne",
};
const problemOf = (known: Record<string, string>, e: unknown): Problem => {
  const key = (e instanceof VerifyError && known[e.code]) || "verifyFailed";
  const n = e instanceof VerifyError ? e.details?.minutes : undefined;
  if (typeof n !== "number") return { key };
  return { key: (n === 1 && ONE_MINUTE[key]) || key, vars: { n } };
};

// ---------- step 1: sign in ----------

/** Two-factor sign-in is the portal's: the card sends the visitor there. */
export function TwoFactor({
  t,
  href,
  onBack,
}: {
  t: T;
  href: string;
  onBack: () => void;
}) {
  return (
    <div className="grid gap-3">
      <p role="status" className="text-sm leading-6 text-ink">
        {t("verifyTwoFactor")}
      </p>
      <a className="btn-primary w-fit max-sm:w-full" href={href}>
        {t("verifyContinuePortal")}
      </a>
      <button type="button" className={linkButton} onClick={onBack}>
        {t("verifyOtherEmail")}
      </button>
    </div>
  );
}

export function EmailForm({
  t,
  onSent,
}: {
  t: T;
  onSent: (email: string) => void;
}) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<Problem | null>(null);
  const [pending, setPending] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const address = email.trim().toLowerCase();
    if (!EMAIL.test(address)) return setError({ key: "verifyEmailInvalid" });
    setPending(true);
    setError(null);
    try {
      await sendCode(address);
    } catch (err) {
      setError(problemOf(SEND_ERRORS, err));
      return setPending(false);
    }
    onSent(address);
  };

  return (
    <form noValidate className="grid gap-2" onSubmit={submit}>
      <div className="flex flex-wrap gap-2">
        <input
          type="email"
          className="field min-w-0 flex-1 basis-44"
          placeholder={t("verifyEmailPlaceholder")}
          aria-label={t("verifyEmailLabel")}
          aria-invalid={error?.key === "verifyEmailInvalid"}
          autoComplete="email"
          maxLength={255}
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setError(null);
          }}
        />
        <button
          type="submit"
          className="btn-primary max-sm:w-full"
          disabled={pending}
        >
          {pending ? <Spinner /> : null}
          {t("verifySendCode")}
        </button>
      </div>
      {error ? <Alert>{t(error.key, error.vars)}</Alert> : null}
    </form>
  );
}

export function CodeStep({
  t,
  email,
  onBack,
  onSignedIn,
  onTwoFactor,
}: {
  t: T;
  email: string;
  onBack: () => void;
  onSignedIn: (email: string) => void;
  onTwoFactor: () => void;
}) {
  // A new `attempt` remounts the boxes, which clears a wrong code and puts the cursor back on the first.
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Problem | null>(null);
  const [wait, setWait] = useState(RESEND_SECONDS);

  useEffect(() => {
    if (wait <= 0) return;
    const tick = window.setTimeout(() => setWait((w) => w - 1), 1000);
    return () => window.clearTimeout(tick);
  }, [wait]);

  const submit = async (code: string) => {
    setBusy(true);
    setError(null);
    let outcome: Awaited<ReturnType<typeof signInWithCode>>;
    try {
      outcome = await signInWithCode(email, code);
    } catch (err) {
      setError(problemOf(SIGN_IN_ERRORS, err));
      setAttempt((a) => a + 1);
      return setBusy(false);
    }
    if (outcome === "two-factor") return onTwoFactor();
    onSignedIn(email);
  };

  const resend = async () => {
    setBusy(true);
    setError(null);
    try {
      await sendCode(email);
      setWait(RESEND_SECONDS);
      setAttempt((a) => a + 1);
    } catch (err) {
      setError(problemOf(SEND_ERRORS, err));
    }
    setBusy(false);
  };

  return (
    <div className="grid gap-3">
      <p className="text-sm leading-6 text-muted">
        {t("verifyCodeSent", { email })}
      </p>
      <CodeBoxes
        key={attempt}
        group={t("verifyCodeGroup")}
        label={(n) => t("verifyDigit", { n })}
        busy={busy}
        invalid={error !== null}
        onDone={submit}
      />
      {busy ? (
        <p role="status" className="flex items-center gap-2 text-sm text-muted">
          <Spinner />
          {t("verifyChecking")}
        </p>
      ) : null}
      {error ? <Alert>{t(error.key, error.vars)}</Alert> : null}
      <div className="flex flex-wrap gap-x-4 gap-y-2">
        <button
          type="button"
          className={linkButton}
          disabled={busy || wait > 0}
          onClick={resend}
        >
          {wait > 0 ? t("verifyResendIn", { n: wait }) : t("verifyResend")}
        </button>
        <button type="button" className={linkButton} onClick={onBack}>
          {t("verifyOtherEmail")}
        </button>
      </div>
    </div>
  );
}
