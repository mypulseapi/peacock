"use client";

import {
  useEffect,
  useId,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  VerifyError,
  checkRequest,
  domainRequest,
  reportRequest,
  type DomainRequest,
  type RequestStatus,
} from "@/lib/store-verify";
import { fill } from "../catalogue-test/labels";
import {
  Alert,
  RecordFields,
  Spinner,
  linkButton,
} from "../catalogue-test/verify-parts";

/**
 * The page a developer opens from the email a merchant asked us to send (`/verify-domain?id=`): who
 * asked, the record, a check, and a way to report the request. No sign-in. The page is a static
 * export, so the id is read in the browser. Text arrives as `labels`.
 */

type View =
  | { at: "loading" }
  | { at: "missing" }
  | { at: "failed" }
  | { at: "request"; id: string; request: DomainRequest };

const LOADING: View = { at: "loading" };
const MISSING: View = { at: "missing" };

/** The text under "This request has ended." for each way it ended. */
const ENDED: Record<Exclude<RequestStatus, "open">, string> = {
  verified: "endedVerified",
  reported: "endedReported",
  expired: "endedExpired",
};

const noSubscription = () => () => {};

function Panel({ children }: { children: ReactNode }) {
  return (
    <div className="mt-8 rounded-2xl border border-line bg-card p-6 shadow-sm max-sm:p-5">
      {children}
    </div>
  );
}

export function VerifyDomainRequest({
  labels,
}: {
  labels: Record<string, string>;
}) {
  const t = (k: string, vars: Record<string, string | number> = {}) =>
    fill(labels[k] ?? k, vars);

  // null until the browser has read the address: the static page has none.
  const query = useSyncExternalStore(
    noSubscription,
    () => window.location.search,
    () => null,
  );
  const params = query === null ? null : new URLSearchParams(query);
  const id = params?.get("id") ?? null;
  const [result, setResult] = useState<{ id: string; view: View } | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!id) return;
    let live = true;
    domainRequest(id).then(
      (request) => {
        if (live) setResult({ id, view: { at: "request", id, request } });
      },
      (e) => {
        if (live)
          setResult({
            id,
            view: {
              at:
                e instanceof VerifyError && e.status === 404
                  ? "missing"
                  : "failed",
            },
          });
      },
    );
    return () => {
      live = false;
    };
  }, [id, attempt]);

  const view = (): View => {
    if (query === null) return LOADING;
    if (!id) return MISSING;
    return result?.id === id ? result.view : LOADING;
  };
  const shown = view();

  if (shown.at === "loading")
    return (
      <Panel>
        <p
          role="status"
          className="flex min-h-32 items-center gap-2 text-sm text-muted"
        >
          <Spinner />
          {t("loading")}
        </p>
      </Panel>
    );
  if (shown.at === "missing")
    return (
      <Panel>
        <p role="status" className="text-sm leading-6 text-ink">
          {t("missing")}
        </p>
      </Panel>
    );
  if (shown.at === "failed")
    return (
      <Panel>
        <div className="grid gap-3">
          <Alert>{t("failed")}</Alert>
          <button
            type="button"
            className="btn-secondary w-fit"
            onClick={() => {
              setResult(null);
              setAttempt((n) => n + 1);
            }}
          >
            {t("retry")}
          </button>
        </div>
      </Panel>
    );
  return (
    <RequestView
      t={t}
      id={shown.id}
      request={shown.request}
      askReport={params?.get("report") === "1"}
    />
  );
}

function RequestView({
  t,
  id,
  request,
  askReport,
}: {
  t: (k: string, vars?: Record<string, string | number>) => string;
  id: string;
  request: DomainRequest;
  /** The email's "Report this request" link opens the confirm step at once. */
  askReport: boolean;
}) {
  const [status, setStatus] = useState<RequestStatus>(request.status);
  const [busy, setBusy] = useState<"check" | "report" | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [failed, setFailed] = useState(false);
  const [confirming, setConfirming] = useState(askReport);
  const askId = useId();
  const vars = {
    domain: request.domain,
    name: request.requester.name,
    email: request.requester.email,
  };

  if (status !== "open")
    return (
      <Panel>
        <h2 className="text-lg font-semibold text-ink">{t("endedTitle")}</h2>
        <p role="status" className="mt-2 text-sm leading-6 text-muted">
          {t(ENDED[status], vars)}
        </p>
      </Panel>
    );

  const check = async () => {
    setBusy("check");
    setFailed(false);
    setNotFound(false);
    try {
      const next = await checkRequest(id);
      setNotFound(next.status === "open");
      setStatus(next.status);
    } catch {
      setFailed(true);
    }
    setBusy(null);
  };

  const report = async () => {
    setBusy("report");
    setFailed(false);
    try {
      await reportRequest(id);
      setStatus("reported");
    } catch {
      setFailed(true);
    }
    setBusy(null);
  };

  return (
    <Panel>
      <p className="text-sm leading-6 text-ink">{t("lead", vars)}</p>
      <div className="mt-4 rounded-xl border border-warning-line bg-warning-bg p-4">
        <p className="text-sm font-semibold text-warning">{t("warnTitle")}</p>
        <p className="mt-1 text-sm leading-6 text-warning">
          {t("warnBody", vars)}
        </p>
      </div>

      <h3 className="mt-6 text-base font-semibold text-ink">
        {t("recordTitle")}
      </h3>
      <p className="mt-1 mb-3 text-sm leading-6 text-muted">
        {t("recordHow", vars)}
      </p>
      <RecordFields record={request.record} t={t} />
      <div className="mt-4 grid gap-3">
        <button
          type="button"
          className="btn-primary w-fit max-sm:w-full"
          disabled={busy !== null}
          onClick={check}
        >
          {busy === "check" ? <Spinner /> : null}
          {t(busy === "check" ? "checking" : "check")}
        </button>
        {notFound ? <Alert>{t("notFound")}</Alert> : null}
        {failed ? <Alert>{t("failed")}</Alert> : null}
      </div>

      <h3 className="mt-6 text-base font-semibold text-ink">
        {t("whatTitle")}
      </h3>
      <p className="mt-1 text-sm leading-6 text-muted">{t("whatBody", vars)}</p>

      <div className="mt-6 border-t border-line pt-5">
        {confirming ? (
          <div
            role="group"
            aria-labelledby={askId}
            className="grid gap-3 rounded-xl border border-critical-line bg-critical-bg p-4"
          >
            <p id={askId} className="text-sm font-semibold text-critical">
              {t("reportAsk")}
            </p>
            <p className="text-sm leading-6 text-ink">
              {t("reportBody", vars)}
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className="btn-secondary"
                disabled={busy !== null}
                onClick={report}
              >
                {busy === "report" ? <Spinner /> : null}
                {t("reportYes")}
              </button>
              <button
                type="button"
                className="btn-ghost"
                autoFocus
                disabled={busy !== null}
                onClick={() => setConfirming(false)}
              >
                {t("reportCancel")}
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            className={linkButton}
            onClick={() => setConfirming(true)}
          >
            {t("report")}
          </button>
        )}
      </div>
    </Panel>
  );
}
