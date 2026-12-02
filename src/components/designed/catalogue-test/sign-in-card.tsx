"use client";

import { useEffect, useId, useRef, useState } from "react";
import { APP_PATHS, appUrl } from "@/lib/site";
import type { T } from "./labels";
import { CodeStep, EmailForm, TwoFactor } from "./verify-card";

/**
 * Under the address bar, once the store's address is valid and the visitor is signed out: an emailed
 * code, then `onSignedIn`. The merchant portal proves the store, so nothing is verified here.
 */

type Step =
  | { at: "email" }
  | { at: "code"; email: string }
  | { at: "twofactor" };

export function SignInCard({
  t,
  domain,
  portal,
  onSignedIn,
}: {
  t: T;
  domain: string;
  /** The portal path to land on, kept through the portal's own sign-in for a two-factor account. */
  portal: string;
  onSignedIn: (email: string) => void;
}) {
  const [step, setStep] = useState<Step>({ at: "email" });
  const titleId = useId();
  const body = useRef<HTMLDivElement>(null);

  // The card opens on a click and moves the keyboard to its field; the code boxes focus themselves.
  useEffect(() => {
    if (step.at === "email") body.current?.querySelector("input")?.focus();
  }, [step.at]);

  return (
    // The hero is centred, so the card opens by growing: the bar slides up instead of jumping.
    <div className="grid grid-rows-[1fr] transition-[grid-template-rows] duration-300 ease-out-soft starting:grid-rows-[0fr] motion-reduce:transition-none">
      <div className="-mx-1 min-h-0 overflow-hidden px-1 pb-1">
        <section
          aria-labelledby={titleId}
          className="rounded-2xl border border-line bg-card px-4 py-4 text-left shadow-sm transition-opacity duration-300 ease-out-soft starting:opacity-0 sm:px-5 motion-reduce:transition-none"
        >
          <h2
            id={titleId}
            className="text-base leading-6 font-semibold text-ink"
          >
            {t("signInTitle", { domain })}
          </h2>
          <p className="mt-1 text-sm leading-6 text-muted">
            {t("signInLead", { domain })}
          </p>
          <div ref={body} className="mt-4" aria-live="polite">
            {step.at === "email" && (
              <EmailForm
                t={t}
                domain={domain}
                onSent={(email) => setStep({ at: "code", email })}
              />
            )}
            {step.at === "code" && (
              <CodeStep
                t={t}
                email={step.email}
                onBack={() => setStep({ at: "email" })}
                onSignedIn={onSignedIn}
                onTwoFactor={() => setStep({ at: "twofactor" })}
              />
            )}
            {step.at === "twofactor" && (
              <TwoFactor
                t={t}
                href={appUrl(
                  `${APP_PATHS.signIn}?redirect=${encodeURIComponent(portal)}`,
                )}
                onBack={() => setStep({ at: "email" })}
              />
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
