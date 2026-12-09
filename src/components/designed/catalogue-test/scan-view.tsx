"use client";

import type { PipelinePage } from "./run-pipeline";

type T = (k: string, v?: Record<string, string | number>) => string;

/**
 * What spider is looking at while the test runs (owner, 4 Dec 2026; the guest-login-flow mockup in
 * pulse/design): finding pages shows the store's home page under a scan line, and the pages found listed
 * below it as they come; reading pages shows the page being read now. The page image is spider's
 * (`image` on the live event, asked of spider's owner); until it sends one, a plain frame stands in.
 * Only the scan line moves, and not with reduced motion.
 */
export function ScanView({
  t,
  status,
  domain,
  pages,
  now,
}: {
  t: T;
  /** discovering or inspecting; anything else draws nothing. */
  status: string;
  domain: string;
  pages: PipelinePage[];
  now: string | null;
}) {
  if (status !== "inspecting" && status !== "discovering") return null;
  // Until spider names the first page it reads, the pages found stay on screen.
  const at =
    status === "inspecting" ? pages.findIndex((p) => p.url === now) : -1;
  const reading = at >= 0;
  const page = reading ? pages[at] : undefined;
  const url = page?.url ?? `https://${domain}/`;
  return (
    <section
      aria-live="polite"
      className="mx-7 mt-6 rounded-xl border border-line bg-card p-5 max-md:mx-4 max-md:mt-5 max-md:p-4"
    >
      <p className="text-sm text-muted">
        {reading
          ? t("scanReading", { n: at + 1, of: pages.length })
          : t("scanFinding", { domain })}
      </p>
      <div className="mt-3 max-w-180 overflow-hidden rounded-lg border border-line">
        <div className="flex min-w-0 items-center gap-1.5 border-b border-line bg-surface-1 px-3 py-2">
          <i aria-hidden className="size-2 shrink-0 rounded-full bg-line" />
          <i aria-hidden className="size-2 shrink-0 rounded-full bg-line" />
          <i aria-hidden className="size-2 shrink-0 rounded-full bg-line" />
          <span className="ml-2 min-w-0 truncate font-mono text-xs text-muted">
            {url}
          </span>
        </div>
        <div className="relative h-72 overflow-hidden bg-surface-1 max-md:h-56">
          {page?.image ? (
            // eslint-disable-next-line @next/next/no-img-element -- the store's own image, any host
            <img
              src={page.image}
              alt=""
              referrerPolicy="no-referrer"
              data-media-ready
              className="size-full object-contain"
            />
          ) : (
            <div aria-hidden className="grid h-full gap-3 p-4">
              {reading ? (
                <div className="grid grid-cols-2 gap-4">
                  <div className="rounded-md bg-line/60" />
                  <div className="grid content-start gap-3">
                    <span className="text-sm font-semibold text-ink">
                      {page?.title}
                    </span>
                    <i className="h-2 rounded bg-line" />
                    <i className="h-2 rounded bg-line" />
                    <i className="h-2 w-3/5 rounded bg-line" />
                  </div>
                </div>
              ) : (
                <>
                  <i className="h-14 rounded-md bg-line/60" />
                  <div className="grid grid-cols-3 gap-3">
                    {[0, 1, 2, 3, 4, 5].map((n) => (
                      <i key={n} className="h-16 rounded-md bg-line/60" />
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
          <span aria-hidden className="scan-line" />
        </div>
      </div>
      {!reading && pages.length > 0 && (
        <>
          <p className="mt-4 text-sm font-semibold text-ink">
            {t("scanRoutes", { n: pages.length })}
          </p>
          <ol className="mt-2 grid max-h-56 list-decimal gap-1 overflow-auto pl-10 font-mono text-xs text-ink">
            {pages.map((p) => (
              <li key={p.url} className="break-all">
                {p.url}
              </li>
            ))}
          </ol>
        </>
      )}
    </section>
  );
}
