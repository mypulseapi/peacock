"use client";

import { useEffect, useId, useRef, useState } from "react";
import Image from "next/image";
import { Lock, MailCheck, X } from "lucide-react";
import { asset } from "@/lib/cdn";
import { APP_PATHS, appUrl } from "@/lib/site";
import {
  emailOwnsStore,
  registerOrganization,
  sessionEmail,
} from "@/lib/store-verify";
import type { T } from "./labels";
import { CodeStep, EmailForm, TwoFactor } from "./sign-in-steps";
import { Alert, Spinner } from "./verify-parts";

/**
 * The sign-in for the full report as a modal (owner, 4 Dec 2026): the button over the blurred findings
 * opens it, and it is a plain sign-in, "Log in with your company account": an emailed code (or the
 * portal for a two-factor account), then the organization the portal needs, then the portal's report of
 * this test. A visitor already signed in goes straight there. The store is verified by the email
 * (owner, 4 Dec 2026): an address on the store's domain opens the portal; any other (a Gmail address)
 * stays here, says why, and the report stays locked until a person verifies the store by hand. A native
 * `<dialog>`: focus stays inside, Escape and the backdrop close it.
 */

type Step =
  | { at: "checking" }
  | { at: "email" }
  | { at: "code"; email: string }
  | { at: "twofactor" }
  | { at: "opening"; email: string }
  | { at: "manual"; email: string }
  | { at: "failed"; email: string };

export function SignInDialog({
  t,
  testId,
  domain,
  locale,
}: {
  t: T;
  testId: string;
  /** The tested store, which the email's domain must match. */
  domain: string;
  /** For the Terms and Privacy Policy links. */
  locale: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [step, setStep] = useState<Step | null>(null);
  const report = `${APP_PATHS.report}?id=${encodeURIComponent(testId)}`;
  // Two-factor sign-in is the portal's: it signs in there and comes back to this report.
  const portalSignIn = appUrl(
    `${APP_PATHS.signIn}?redirect=${encodeURIComponent(report)}`,
    locale,
  );

  // Signed in, or just now: the organization the portal needs, then the portal itself, when the
  // email's domain is the store's; otherwise the store waits for a person to verify it.
  const enter = async (email: string) => {
    setStep({ at: "opening", email });
    try {
      await registerOrganization();
    } catch {
      return setStep({ at: "failed", email });
    }
    if (!emailOwnsStore(email, domain)) return setStep({ at: "manual", email });
    window.location.assign(appUrl(report, locale));
  };

  const show = () => {
    setStep({ at: "checking" });
    ref.current?.showModal();
    void sessionEmail().then((email) =>
      email ? enter(email) : setStep({ at: "email" }),
    );
  };
  const close = () => ref.current?.close();
  const manual = step?.at === "manual";

  // The field takes the keyboard when the form appears; the code boxes focus themselves.
  useEffect(() => {
    if (step?.at === "email") ref.current?.querySelector("input")?.focus();
  }, [step?.at]);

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
        aria-labelledby={titleId}
        onClose={() => setStep(null)}
        // A click on the backdrop lands on the dialog itself, never on its content.
        onClick={(e) => e.target === e.currentTarget && close()}
        className="m-auto w-[calc(100%-2rem)] max-w-[440px] rounded-2xl border border-line bg-card p-0 text-ink shadow-xl backdrop:bg-ink/40"
      >
        <div className="relative px-8 pt-8 pb-7 max-md:px-5 max-md:pt-6">
          <button
            type="button"
            onClick={close}
            aria-label={t("close")}
            className="absolute top-4 right-4 grid size-9 cursor-pointer place-items-center rounded-full text-muted hover:bg-surface-1 hover:text-ink"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
          {/* As a sign-in page (the owner's reference, 4 Dec 2026): logo, title, one line, the form, terms.
              The logo is marked ready, so it never takes the loading placeholder images in `main` get. */}
          <div className="grid justify-items-center pt-4 text-center">
            <Image
              src={asset("brand/logo-v2.webp")}
              alt="Pulse"
              width={84}
              height={28}
              data-media-ready
              className="h-7 w-auto theme-dark:hidden"
            />
            <Image
              src={asset("brand/logo-white-v2.webp")}
              alt=""
              width={84}
              height={28}
              data-media-ready
              className="hidden h-7 w-auto theme-dark:inline"
            />
            <h2
              id={titleId}
              className="mt-6 text-2xl font-semibold tracking-tight text-balance text-ink"
            >
              {t(manual ? "manualTitle" : "loginTitle")}
            </h2>
            {!manual && (
              <p className="mt-2 text-[15px] text-muted">{t("loginLead")}</p>
            )}
          </div>
          <div className="mt-7" aria-live="polite">
            {(step?.at === "checking" || step?.at === "opening") && (
              <p
                role="status"
                className="flex items-center gap-2 text-sm text-muted"
              >
                <Spinner />
                {t(step.at === "opening" ? "opening" : "verifyChecking")}
              </p>
            )}
            {step?.at === "email" && (
              <EmailForm
                t={t}
                onSent={(email) => setStep({ at: "code", email })}
              />
            )}
            {step?.at === "code" && (
              <CodeStep
                t={t}
                email={step.email}
                onBack={() => setStep({ at: "email" })}
                onSignedIn={(email) => void enter(email)}
                onTwoFactor={() => setStep({ at: "twofactor" })}
              />
            )}
            {step?.at === "twofactor" && (
              <TwoFactor
                t={t}
                href={portalSignIn}
                onBack={() => setStep({ at: "email" })}
              />
            )}
            {step?.at === "manual" && (
              <div className="grid gap-5">
                <p
                  role="status"
                  className="flex gap-3 rounded-xl border border-warning-line bg-warning-bg p-4 text-left text-sm leading-6 text-ink"
                >
                  <MailCheck
                    className="mt-0.5 size-5 shrink-0 text-warning"
                    aria-hidden="true"
                  />
                  {t("manualBody", {
                    mail: step.email.split("@").pop() ?? "",
                    domain,
                    email: step.email,
                  })}
                </p>
                <button
                  type="button"
                  className="btn-primary w-full"
                  onClick={close}
                >
                  {t("manualDone")}
                </button>
              </div>
            )}
            {step?.at === "failed" && (
              <div className="grid gap-3">
                <Alert>{t("verifyFailed")}</Alert>
                <button
                  type="button"
                  className="btn-secondary w-fit"
                  onClick={() => void enter(step.email)}
                >
                  {t("verifyRetry")}
                </button>
              </div>
            )}
          </div>
          <p hidden={manual} className="mt-6 text-center text-sm text-muted">
            {t("loginTermsBefore")}{" "}
            <a
              href={`/${locale}/terms`}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-ink underline underline-offset-4"
            >
              {t("loginTerms")}
            </a>{" "}
            {t("loginTermsAnd")}{" "}
            <a
              href={`/${locale}/privacy`}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-ink underline underline-offset-4"
            >
              {t("loginPrivacy")}
            </a>
            .
          </p>
        </div>
      </dialog>
    </>
  );
}
