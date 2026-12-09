import { Lock } from "lucide-react";
import { APP_PATHS, appUrl } from "@/lib/site";
import type { T } from "./labels";

/**
 * The sign-in for the full report (owner, 8 Dec 2026): a link to the merchant portal's own sign-in
 * page, which carries the visitor back to this report once signed in. `store` lets the portal say
 * whose report opens. Signing in, two-factor and the account's organization are the portal's.
 */
export function SignInLink({
  t,
  testId,
  domain,
  locale,
}: {
  t: T;
  testId: string;
  /** The tested store, named on the portal's sign-in page. */
  domain: string;
  locale: string;
}) {
  const report = `${APP_PATHS.report}?id=${encodeURIComponent(testId)}`;
  const href = appUrl(
    `${APP_PATHS.signIn}?redirect=${encodeURIComponent(report)}&store=${encodeURIComponent(domain)}`,
    locale,
  );
  return (
    <a href={href} className="btn-primary">
      <Lock className="size-4" aria-hidden="true" />
      {t("loginFull")}
    </a>
  );
}
