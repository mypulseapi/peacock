"use client";

import { useEffect, useRef } from "react";

import type { PipelinePage } from "./run-pipeline";

type T = (k: string, v?: Record<string, string | number>) => string;

/**
 * What spider is doing while the test runs (owner, 4 Dec 2026; the guest-login-flow mockup in
 * pulse/design), as one list the full width of the card: finding pages lists the pages found as they
 * come; reading pages lists the pages to read, the one being read now marked and kept in view, the
 * ones read dimmed. The browser frame that showed the page under a scan line is gone until spider
 * sends real page screenshots (owner, 9 Dec 2026: "bỏ khung trình duyệt ... khi nào suman update thì
 * mới thêm lại"); it is in this file's git history, with the `.scan-line` style still in globals.css.
 */
/** The scheme and host of an address, or nothing when it does not parse. */
const origin = (url: string) => {
  try {
    return new URL(url).origin;
  } catch {
    return "";
  }
};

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
  const list = useRef<HTMLOListElement>(null);
  // Until spider names the first page it reads, the pages found stay on screen.
  const at =
    status === "inspecting" ? pages.findIndex((p) => p.url === now) : -1;
  const reading = at >= 0;
  // The page being read stays in the list's view; only the list scrolls, never the page.
  useEffect(() => {
    const ol = list.current;
    const li = reading ? ol?.children[at] : undefined;
    if (ol && li instanceof HTMLElement)
      ol.scrollTop = li.offsetTop - (ol.clientHeight - li.offsetHeight) / 2;
  }, [reading, at]);
  if (status !== "inspecting" && status !== "discovering") return null;
  const tone = (p: PipelinePage, i: number) =>
    i === at
      ? "font-semibold text-primary"
      : reading && (p.state === "done" || p.state === "skipped")
        ? "text-muted"
        : "text-ink";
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
      {pages.length > 0 && (
        <>
          {!reading && (
            <p className="mt-4 text-sm font-semibold text-ink">
              {t("scanRoutes", { n: pages.length })}
            </p>
          )}
          <ol
            ref={list}
            className="relative mt-2 grid max-h-80 content-start gap-1 overflow-auto font-mono text-xs"
          >
            {pages.map((p, i) => (
              <li
                key={p.url}
                aria-current={i === at ? "step" : undefined}
                className={`flex min-w-0 gap-2 ${tone(p, i)}`}
              >
                <span
                  className="shrink-0 text-right tabular-nums text-muted"
                  style={{ width: `${String(pages.length).length + 1}ch` }}
                >
                  {i + 1}.
                </span>
                <span className="min-w-0 break-all" title={p.url}>
                  {/* A phone drops the store's address, named in the line above, so a row fits one line. */}
                  <span className="max-md:hidden">{origin(p.url)}</span>
                  {p.url.slice(origin(p.url).length)}
                </span>
              </li>
            ))}
          </ol>
        </>
      )}
    </section>
  );
}
