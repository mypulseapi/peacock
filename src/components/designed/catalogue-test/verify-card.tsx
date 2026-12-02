"use client";

import {
  useCallback,
  useEffect,
  useId,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { Check } from "lucide-react";
import { APP_PATHS, appUrl } from "@/lib/site";
import {
  RESEND_SECONDS,
  VerifyError,
  checkDns,
  claimDomain,
  sendCode,
  sendToDeveloper,
  sessionEmail,
  signInWithCode,
  signOut,
  startProof,
  type DnsRecord,
} from "@/lib/store-verify";
import { CodeBoxes } from "./code-boxes";
import type { T } from "./labels";
import { Alert, RecordFields, Spinner, linkButton } from "./verify-parts";

/**
 * Under the homepage test's preview: sign in with an emailed code, prove the store, then open the
 * full report in the portal. Three steps; the second splits into the ways to prove a store.
 * Text arrives as `t`, from the page's labels.
 */

type Phase =
  | { at: "boot" }
  | { at: "email" }
  | { at: "code"; email: string }
  | { at: "twofactor" }
  | { at: "setup" }
  | { at: "failed" }
  | { at: "choose"; orgId: string; reason: string | null }
  | { at: "done"; byEmail: boolean };

/** The step each phase belongs to. */
const STEP: Record<Phase["at"], 1 | 2 | 3> = {
  boot: 1,
  email: 1,
  code: 1,
  twofactor: 1,
  setup: 2,
  failed: 2,
  choose: 2,
  done: 3,
};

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
const DEVELOPER_ERRORS: Record<string, string> = {
  SAME_ADDRESS: "verifyDevSame",
  DEVELOPER_LIMIT: "verifyDevLimit",
  DEVELOPER_BLOCKED: "verifyDevBlocked",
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

/** Why the visitor's email did not prove the store; spider's `details.reason`. */
const REASONS: Record<string, string> = {
  free_provider: "verifyReasonFreeProvider",
  platform: "verifyReasonPlatform",
  other_domain: "verifyReasonOtherDomain",
};

const DOT = {
  done: "border border-success-line bg-success-bg text-success",
  current: "bg-primary text-on-primary",
  todo: "border border-line-control text-muted",
} as const;

function Step({
  n,
  state,
  title,
  done,
  children,
}: {
  n: number;
  state: keyof typeof DOT;
  title: string;
  /** What the step says once it is done. */
  done?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <li className="px-4 py-3.5 sm:px-5">
      <div className="flex items-start gap-3">
        <span
          className={`grid size-6 shrink-0 place-items-center rounded-full text-xs font-semibold tabular-nums ${DOT[state]}`}
        >
          {state === "done" ? (
            <Check className="size-3.5" strokeWidth={2.5} aria-hidden />
          ) : (
            n
          )}
        </span>
        <span
          className={`min-w-0 text-sm leading-6 [overflow-wrap:anywhere] ${state === "todo" ? "text-muted" : "font-medium text-ink"}`}
        >
          {state === "done" ? done : title}
        </span>
      </div>
      {children ? <div className="mt-3 sm:pl-9">{children}</div> : null}
    </li>
  );
}

export function VerifyCard({
  t,
  domain,
  testId,
  contactHref,
}: {
  t: T;
  /** The tested store's domain. */
  domain: string;
  /** The homepage test, so the portal opens on its report. */
  testId: string;
  contactHref: string;
}) {
  const [phase, setPhase] = useState<Phase>({ at: "boot" });
  const [who, setWho] = useState<string | null>(null);
  const [signOutFailed, setSignOutFailed] = useState(false);
  const titleId = useId();

  /** Signed in: make the organization, then see if the domain is verified or the email proves it. */
  const enter = useCallback(
    async (email: string) => {
      setWho(email);
      setPhase({ at: "setup" });
      try {
        const proof = await startProof(domain);
        setPhase(
          proof.kind === "verified"
            ? { at: "done", byEmail: proof.byEmail }
            : { at: "choose", orgId: proof.orgId, reason: proof.reason },
        );
      } catch {
        setPhase({ at: "failed" });
      }
    },
    [domain],
  );

  useEffect(() => {
    let live = true;
    void sessionEmail().then((email) => {
      if (!live) return;
      if (email) return void enter(email);
      setPhase({ at: "email" });
    });
    return () => {
      live = false;
    };
  }, [enter]);

  const leave = async () => {
    try {
      await signOut();
    } catch {
      return setSignOutFailed(true);
    }
    setSignOutFailed(false);
    setWho(null);
    setPhase({ at: "email" });
  };

  const step = STEP[phase.at];
  const report = `${APP_PATHS.report}?id=${encodeURIComponent(testId)}`;
  // Two-factor sign-in is the portal's: it signs in there and comes back to this report.
  const portalSignIn = appUrl(
    `${APP_PATHS.signIn}?redirect=${encodeURIComponent(report)}`,
  );
  const proved =
    phase.at === "done"
      ? t(phase.byEmail ? "verifyDoneEmail" : "verifyDone", { domain })
      : undefined;

  const signInBody = () => {
    if (phase.at === "boot")
      return (
        <p role="status" className="flex items-center gap-2 text-sm text-muted">
          <Spinner />
          {t("verifyChecking")}
        </p>
      );
    if (phase.at === "email")
      return (
        <EmailForm
          t={t}
          domain={domain}
          onSent={(email) => setPhase({ at: "code", email })}
        />
      );
    if (phase.at === "code")
      return (
        <CodeStep
          t={t}
          email={phase.email}
          onBack={() => setPhase({ at: "email" })}
          onSignedIn={enter}
          onTwoFactor={() => setPhase({ at: "twofactor" })}
        />
      );
    if (phase.at === "twofactor")
      return (
        <TwoFactor
          t={t}
          href={portalSignIn}
          onBack={() => setPhase({ at: "email" })}
        />
      );
    return null;
  };

  const proofBody = () => {
    if (phase.at === "setup")
      return (
        <p role="status" className="flex items-center gap-2 text-sm text-muted">
          <Spinner />
          {t("verifySetup")}
        </p>
      );
    if (phase.at === "failed")
      return (
        <div className="grid gap-2">
          <Alert>{t("verifyFailed")}</Alert>
          <button
            type="button"
            className="btn-secondary w-fit"
            onClick={() => void enter(who ?? "")}
          >
            {t("verifyRetry")}
          </button>
        </div>
      );
    if (phase.at === "choose")
      return (
        <Choose
          t={t}
          domain={domain}
          orgId={phase.orgId}
          reason={phase.reason}
          testId={testId}
          contactHref={contactHref}
          onVerified={() => setPhase({ at: "done", byEmail: false })}
        />
      );
    return null;
  };

  return (
    <section aria-labelledby={titleId} className="w-full max-w-3xl">
      <h4 id={titleId} className="text-lg font-semibold text-ink">
        {t("verifyTitle", { domain })}
      </h4>
      <div className="mt-3 rounded-2xl border border-line bg-card shadow-sm">
        <ol className="divide-y divide-line" aria-live="polite">
          <Step
            n={1}
            state={step > 1 ? "done" : "current"}
            title={t("verifyStepSignIn")}
            done={
              <>
                {t("verifySignedIn", { email: who ?? "" })} &middot;{" "}
                <button type="button" className={linkButton} onClick={leave}>
                  {t("verifySignOut")}
                </button>
              </>
            }
          >
            {signInBody()}
          </Step>
          <Step
            n={2}
            state={step > 2 ? "done" : step === 2 ? "current" : "todo"}
            title={t("verifyStepVerify", { domain })}
            done={proved}
          >
            {proofBody()}
          </Step>
          <Step
            n={3}
            state={step === 3 ? "current" : "todo"}
            title={t(step === 3 ? "verifyStepReady" : "verifyStepReport")}
          >
            {step === 3 ? (
              <a className="btn-primary max-sm:w-full" href={appUrl(report)}>
                {t("verifyOpenReport")}
              </a>
            ) : null}
          </Step>
        </ol>
        {signOutFailed ? (
          <Alert className="border-t border-line px-4 py-3 sm:px-5">
            {t("verifyFailed")}
          </Alert>
        ) : null}
      </div>
    </section>
  );
}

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
  domain,
  onSent,
}: {
  t: T;
  domain: string;
  onSent: (email: string) => void;
}) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<Problem | null>(null);
  const [pending, setPending] = useState(false);
  const noteId = useId();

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
          placeholder={t("verifyEmailPlaceholder", { domain })}
          aria-label={t("verifyEmailLabel")}
          aria-describedby={noteId}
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
      <p id={noteId} className="text-sm leading-6 text-muted">
        {t("verifyEmailNote", { domain })}
      </p>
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

// ---------- step 2: the ways to prove a store ----------

const TABS = [
  ["dns", "verifyTabDns"],
  ["developer", "verifyTabDeveloper"],
] as const;

function Choose({
  t,
  domain,
  orgId,
  reason,
  testId,
  contactHref,
  onVerified,
}: {
  t: T;
  domain: string;
  orgId: string;
  reason: string | null;
  testId: string;
  contactHref: string;
  onVerified: () => void;
}) {
  const [tab, setTab] = useState<(typeof TABS)[number][0]>("dns");
  // Claimed once for both tabs: the developer's email names the record that the claim made.
  const [record, setRecord] = useState<DnsRecord | "failed" | null>(null);
  const [tries, setTries] = useState(0);

  useEffect(() => {
    let live = true;
    claimDomain(orgId, domain).then(
      (r) => {
        if (live) setRecord(r);
      },
      () => {
        if (live) setRecord("failed");
      },
    );
    return () => {
      live = false;
    };
  }, [orgId, domain, tries]);

  return (
    <div className="grid gap-3.5">
      <div className="grid gap-1">
        <p className="text-sm leading-6 font-medium text-ink">
          {t("verifyChoose", { domain })}
        </p>
        {reason !== null ? (
          <p className="text-sm leading-6 text-muted">
            {t(REASONS[reason] ?? REASONS.other_domain, { domain })}
          </p>
        ) : null}
      </div>
      <div
        role="group"
        aria-label={t("verifyTabsLabel", { domain })}
        className="flex flex-wrap gap-2"
      >
        {TABS.map(([name, label]) => (
          <button
            key={name}
            type="button"
            aria-pressed={tab === name}
            onClick={() => setTab(name)}
            className={`min-h-10 rounded-full border px-4 text-sm font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${tab === name ? "border-primary-line bg-primary-tint text-ink" : "border-line text-muted hover:bg-surface-1 hover:text-ink"}`}
          >
            {t(label)}
          </button>
        ))}
      </div>
      {record === "failed" ? (
        <div className="grid gap-2">
          <Alert>{t("verifyFailed")}</Alert>
          <button
            type="button"
            className="btn-secondary w-fit"
            onClick={() => {
              setRecord(null);
              setTries((n) => n + 1);
            }}
          >
            {t("verifyRetry")}
          </button>
        </div>
      ) : (
        <>
          {/* Both panels stay mounted, so a sent request or a "not found yet" survives a switch of tab. */}
          <div className={tab === "dns" ? "grid gap-3" : "hidden"}>
            <DnsPanel
              t={t}
              domain={domain}
              orgId={orgId}
              record={record}
              onVerified={onVerified}
            />
          </div>
          <div className={tab === "developer" ? "grid gap-3" : "hidden"}>
            <DeveloperPanel
              t={t}
              domain={domain}
              orgId={orgId}
              testId={testId}
              ready={record !== null}
              contactHref={contactHref}
            />
          </div>
        </>
      )}
    </div>
  );
}

function DnsPanel({
  t,
  domain,
  orgId,
  record,
  onVerified,
}: {
  t: T;
  domain: string;
  orgId: string;
  record: DnsRecord | "failed" | null;
  onVerified: () => void;
}) {
  const [state, setState] = useState<
    "idle" | "checking" | "missing" | "failed"
  >("idle");

  const check = async () => {
    setState("checking");
    try {
      const { verified } = await checkDns(orgId, domain);
      if (verified) return onVerified();
      setState("missing");
    } catch {
      setState("failed");
    }
  };

  if (record === null)
    return (
      <p role="status" className="flex items-center gap-2 text-sm text-muted">
        <Spinner />
        {t("verifySetup")}
      </p>
    );
  if (record === "failed") return null;

  return (
    <>
      <p className="text-sm leading-6 text-muted">
        {t("verifyDnsBody", { domain })}
      </p>
      <RecordFields record={record} t={t} />
      <p className="text-sm leading-6 text-muted">{t("verifyDnsLate")}</p>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <button
          type="button"
          className="btn-secondary max-sm:w-full"
          disabled={state === "checking"}
          onClick={check}
        >
          {state === "checking" ? <Spinner /> : null}
          {t(state === "checking" ? "verifyCheckingNow" : "verifyCheckNow")}
        </button>
      </div>
      {state === "missing" ? <Alert>{t("verifyDnsMissing")}</Alert> : null}
      {state === "failed" ? <Alert>{t("verifyFailed")}</Alert> : null}
    </>
  );
}

function DeveloperPanel({
  t,
  domain,
  orgId,
  testId,
  ready,
  contactHref,
}: {
  t: T;
  domain: string;
  orgId: string;
  testId: string;
  /** The domain is claimed, so spider has a record to send. */
  ready: boolean;
  contactHref: string;
}) {
  const [email, setEmail] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [error, setError] = useState<Problem | null>(null);
  const [pending, setPending] = useState(false);

  const send = async (e: FormEvent) => {
    e.preventDefault();
    const address = email.trim().toLowerCase();
    if (!EMAIL.test(address)) return setError({ key: "verifyEmailInvalid" });
    setPending(true);
    setError(null);
    try {
      await sendToDeveloper(orgId, domain, address, testId);
      setSentTo(address);
    } catch (err) {
      setError(problemOf(DEVELOPER_ERRORS, err));
    }
    setPending(false);
  };

  if (sentTo)
    return (
      <>
        <p role="status" className="text-sm leading-6 text-ink">
          {t("verifyDevSent", { email: sentTo, domain })}
        </p>
        <button
          type="button"
          className="btn-secondary w-fit"
          onClick={() => {
            setSentTo(null);
            setEmail("");
          }}
        >
          {t("verifyDevAnother")}
        </button>
      </>
    );

  return (
    <form noValidate className="grid gap-3" onSubmit={send}>
      <p className="text-sm leading-6 text-muted">
        {t("verifyDevBody", { domain })}
      </p>
      <div className="flex flex-wrap gap-2">
        <input
          type="email"
          className="field min-w-0 flex-1 basis-44"
          placeholder={t("verifyDevPlaceholder")}
          aria-label={t("verifyDevLabel")}
          aria-invalid={error?.key === "verifyEmailInvalid"}
          autoComplete="off"
          maxLength={255}
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setError(null);
          }}
        />
        <button
          type="submit"
          className="btn-secondary max-sm:w-full"
          disabled={pending || !ready}
        >
          {pending ? <Spinner /> : null}
          {t("verifyDevSend")}
        </button>
      </div>
      {error ? (
        <Alert>
          {t(error.key, error.vars)}
          {error.key === "verifyDevBlocked" ? (
            <>
              {" "}
              <a
                href={contactHref}
                className="font-medium underline underline-offset-4"
              >
                {t("verifyContact")}
              </a>
            </>
          ) : null}
        </Alert>
      ) : null}
    </form>
  );
}
