"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { ArrowUp, Clock, Globe, LoaderCircle, Tag } from "lucide-react";
import { Turnstile } from "@/components/Turnstile";
import { AddressBar } from "./address-bar";
import { Result } from "./result";
import { BlockedGuide } from "./blocked-guide";
import { RunPipeline } from "./run-pipeline";
import { fill } from "./labels";
import {
  domainOf,
  pollTest,
  startTest,
  useSearch,
  testConfig,
  TestError,
  type LiveEvent,
  type RequirementResult,
  type TestConfig,
  type TestState,
} from "@/lib/catalogue-test";

/**
 * Test My Catalogue (rainbow `ODIN/specs/nlr/requirements/store-url-audit/store-url-audit.md`).
 * A visitor runs it without signing in (owner's sketch, 3 Dec 2026; it had moved behind sign-in on 2 Dec):
 * the bar starts a test, and the run, live, then replaces the bar, as a shared `?id=` link does. Then the
 * result the way Pingdom shows a speed test (owner, 2026-11-04): number tiles, what each
 * Pulse product would fix as counts, the first findings shown, the rest behind sign-in.
 *
 * Text arrives as props: `designedText` reads the static export's render store, which a client
 * cannot. `{name}` in a label is filled here.
 */
export type Labels = Record<string, string>;

/** A test in one of these states has stopped: its clock stops at its last event. */
const OVER = ["done", "failed", "blocked"];

const reducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

interface Row {
  url: string;
  title?: string;
  state: "queued" | "inspecting" | "done" | "skipped";
  reason?: string;
  facts?: LiveEvent["facts"];
  image?: string;
}

export function CatalogueTest({
  labels,
  locale,
  header,
  ask,
  links,
}: {
  labels: Labels;
  locale: string;
  header: ReactNode;
  /** One line under the bar: ask us to run it instead. Shown with the form, not during a run. */
  ask: ReactNode;
  /** Every page of the site under the bar (`home-links.tsx`). Shown with the form, not during a run. */
  links: ReactNode;
}) {
  const t = useCallback(
    (k: string, vars: Record<string, string | number> = {}) =>
      fill(labels[k] ?? k, vars),
    [labels],
  );
  const num = useCallback(
    (n: number) =>
      new Intl.NumberFormat(locale === "vi" ? "vi-VN" : "en-US").format(n),
    [locale],
  );

  // What spider can test today, from its config; laptops and monitors until it answers.
  const [categories, setCategories] = useState<string[]>(["laptop", "monitor"]);
  // Pages one test may read, from the same config; the form stays disabled until it answers.
  const [maxUrls, setMaxUrls] = useState(1);
  // All 780 categories of the canonical taxonomy, grouped and labelled by the service.
  const [taxonomy, setTaxonomy] = useState<
    Pick<TestConfig, "groups" | "labels" | "draft">
  >({});
  // A shared result opens straight on it; ?url= prefills the form (the homepage box links here).
  const search = useSearch();
  const [pages, setPages] = useState<string[]>([]);
  const [pagesOk, setPagesOk] = useState(false);
  const [category, setCategory] = useState<string>("");
  const [enabled, setEnabled] = useState<boolean | null>(null);
  // The config could not be fetched: not the same as the test being switched off. Saying "opens
  // soon" for a failed request told visitors it was closed when it was broken.
  const [unavailable, setUnavailable] = useState(false);
  const [token, setToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Bumped on every submit, so polling restarts even when the API hands back the id already shown:
  // a reused test has the same id, and without this the page sat on "Waiting in line" (BUG-104).
  const [run, setRun] = useState(0);
  // A failed start spent its token too: a new widget, without starting a run (20 Nov 2026).
  const [retry, setRetry] = useState(0);
  const [chosen, setId] = useState<string | null | undefined>(undefined);
  const id = chosen === undefined ? search.get("id") : chosen;
  const [state, setState] = useState<TestState | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [reqs, setReqs] = useState<
    Record<string, Record<RequirementResult, number>>
  >({});
  const [now, setNow] = useState<string | null>(null);
  // From the live events: spider says "evaluating" only as an event, never as the stored status, so
  // the page keeps it here (step 4 of the pipeline); the products found on the store; when it started.
  const [evaluating, setEvaluating] = useState(false);
  const [found, setFound] = useState<number | null>(null);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState<number | null>(null);
  const started = useRef<number | null>(null);
  const cursor = useRef(0);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    testConfig()
      .then((c) => {
        setEnabled(c.enabled);
        setMaxUrls(c.maxUrls);
        if (c.categories?.length) setCategories(c.categories);
        setTaxonomy({ groups: c.groups, labels: c.labels, draft: c.draft });
      })
      .catch(() => setUnavailable(true));
  }, []);

  const apply = useCallback((e: LiveEvent) => {
    if (e.type === "status" && e.status === "evaluating") setEvaluating(true);
    if (e.type === "discovered" && e.discovered !== undefined)
      setFound(e.discovered);
    if (e.type === "discovered" && e.urls)
      setRows(e.urls.map((url) => ({ url, state: "queued" })));
    if (e.type === "inspecting" && e.url) {
      setNow(e.url);
      setRows((r) =>
        r.map((x) =>
          x.url === e.url
            ? { ...x, state: "inspecting", image: e.image ?? x.image }
            : x,
        ),
      );
    }
    if (e.type === "inspected" && e.url) {
      setRows((r) =>
        r.map((x) =>
          x.url === e.url
            ? { ...x, state: "done", title: e.title, facts: e.facts }
            : x,
        ),
      );
      if (e.reqs)
        setReqs((prev) => {
          const next = { ...prev };
          for (const [rid, res] of Object.entries(e.reqs!)) {
            const c = {
              ...(next[rid] ?? {
                supported: 0,
                partial: 0,
                buried: 0,
                insufficient: 0,
              }),
            };
            c[res]++;
            next[rid] = c;
          }
          return next;
        });
    }
    if (e.type === "skipped" && e.url)
      setRows((r) =>
        r.map((x) =>
          x.url === e.url ? { ...x, state: "skipped", reason: e.reason } : x,
        ),
      );
  }, []);

  // Poll while running; play each batch across the interval so the ticker moves rather than jumps.
  useEffect(() => {
    if (!id) return;
    let stop = false;
    let handle: number | undefined;
    const tick = async () => {
      try {
        const s = await pollTest(id, cursor.current);
        if (stop) return;
        cursor.current = s.cursor;
        setState(s);
        if (started.current === null && s.events.length) {
          started.current = s.events[0].at;
          setStartedAt(started.current);
        }
        // A finished test (a reused one too) shows how long it ran, not how long ago it started.
        const last = s.events[s.events.length - 1]?.at;
        const end = OVER.includes(s.status) && last ? last : Date.now();
        if (started.current !== null) setElapsed(end - started.current);
        const gap =
          s.nextPollMs && !reducedMotion()
            ? s.nextPollMs / Math.max(1, s.events.length)
            : 0;
        s.events.forEach((e, i) => {
          if (gap)
            timers.current.push(window.setTimeout(() => apply(e), i * gap));
          else apply(e);
        });
        if (s.nextPollMs) handle = window.setTimeout(tick, s.nextPollMs);
      } catch (e) {
        if (!stop)
          setError(
            e instanceof TestError && e.status === 404
              ? t("notFound")
              : t("error"),
          );
      }
    };
    tick();
    return () => {
      stop = true;
      if (handle) clearTimeout(handle);
      timers.current.forEach(clearTimeout);
      timers.current = [];
    };
  }, [id, run, apply, t]);

  // The clock ticks every second while the test runs, not only when a poll lands (owner, 6 Nov 2026).
  const live =
    startedAt !== null &&
    !OVER.includes(state?.status ?? "");
  useEffect(() => {
    if (!live) return;
    const h = window.setInterval(
      () => setElapsed(Date.now() - startedAt!),
      1000,
    );
    return () => clearInterval(h);
  }, [live, startedAt]);

  const domain = domainOf(pages[0] ?? "");

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!pages.length || !pagesOk || !token) return;
    setBusy(true);
    setError(null);
    try {
      const r = await startTest(pages, token, category || undefined);
      cursor.current = 0;
      setRows([]);
      setReqs({});
      setEvaluating(false);
      setFound(null);
      setStartedAt(null);
      setElapsed(null);
      started.current = null;
      setState(null);
      setId(r.id);
      setRun((n) => n + 1);
      setToken("");
      window.history.replaceState(null, "", `?id=${r.id}`);
      // The run takes the bar's place, so the page starts from its top.
      window.scrollTo({ top: 0, behavior: "auto" });
    } catch (e) {
      const err = e as TestError;
      setToken("");
      setRetry((n) => n + 1);
      setError(
        err.details
          ? Object.values(err.details)[0]!
          : err.status === 429
            ? t("tooMany")
            : err.status === 503
              ? t("closed")
              : t("error"),
      );
    } finally {
      setBusy(false);
    }
  };

  const reset = () => {
    setId(null);
    setState(null);
    setRows([]);
    setReqs({});
    setEvaluating(false);
    setFound(null);
    setStartedAt(null);
    setElapsed(null);
    started.current = null;
    cursor.current = 0;
    window.history.replaceState(null, "", window.location.pathname);
  };

  const status = state?.status ?? (id ? "queued" : null);
  // The tested category in the page's language, from the service's labels (develop #8). No category
  // is shown as a draft (owner, 9 Nov 2026); `draft` only picks the service's own words below.
  const categoryLabel = state?.category
    ? (taxonomy.labels?.[state.category]?.[locale === "vi" ? "vi" : "en"] ??
      (labels[`cat_${state.category}`] ? t(`cat_${state.category}`) : null))
    : null;
  const draft = Boolean(
    state?.category && taxonomy.draft?.includes(state.category),
  );
  const teaser = state?.teaser ?? null;
  // A draft checklist's requirements and questions have no catalogue line, and an id like "brand"
  // can mean something else in a calibrated one: the service's own words for those, else the id.
  const said = useMemo(
    () =>
      Object.fromEntries([
        ...(teaser?.requirements ?? []).map((r) => [`req_${r.id}`, r.label]),
        ...(teaser?.requests ?? []).map((q) => [`ask_${q.id}`, q.ask]),
      ]) as Record<string, string>,
    [teaser],
  );
  const tr = useCallback(
    (k: string, vars?: Record<string, string | number>) => {
      if (!/^(req|ask|fact)_/.test(k) || (labels[k] && !(draft && said[k])))
        return t(k, vars);
      const s = said[k] ?? k.slice(k.indexOf("_") + 1).replace(/[-_]/g, " ");
      return s.charAt(0).toUpperCase() + s.slice(1);
    },
    [t, labels, draft, said],
  );
  const done = rows.filter(
    (r) => r.state === "done" || r.state === "skipped",
  ).length;

  // The run as a pipeline of stations (owner, 5 Nov 2026; the designer's progress mockup).
  const pipeline = (
    <>
      <RunPipeline
        t={tr}
        num={num}
        status={
          evaluating && status === "inspecting"
            ? "evaluating"
            : (status ?? "queued")
        }
        domain={state?.domain ?? domain ?? ""}
        ahead={state?.ahead}
        found={found}
        sampled={rows.length}
        read={done}
        now={now}
        pages={rows}
        reqs={reqs}
        startedAt={startedAt}
        elapsed={elapsed}
        category={categoryLabel}
        onReset={reset}
        reason={
          state?.reason === "no_category"
            ? t("reason_no_category")
            : // Every page read was something else, agoda.com's hotel maps under "tea-garden".
              status === "failed" &&
                rows.length > 0 &&
                rows.every(
                  (r) => r.state === "skipped" && r.reason === "not-a-product",
                )
              ? t("reason_no_products")
              : null
        }
      />
      {status === "blocked" && (
        <BlockedGuide t={t} contactHref={`/${locale}/contact`} />
      )}
      {error && (
        <p className="mt-4 text-sm text-ink" role="alert">
          {error}
        </p>
      )}
    </>
  );

  return (
    // Fills the screen's column: the hero centres itself in it, a run starts at its top (owner's sketch).
    <div className="flex flex-1 flex-col">
      {/* Before a run: the heading, the bar and the site's pages (owner's sketch, 3 Dec 2026). The hero
          background clips sideways only, so the category list can hang below it (`z-10`). */}
      {!id && (
        <section className="relative isolate z-10 flex flex-1 flex-col overflow-x-clip bg-card">
          {/* A row around `frame` so it grows to its usual width (it is content-box with auto margins, and a
              flex column would shrink it to its content), and stretches to the hero's height. */}
          <div className="flex flex-1">
            <div className="frame flex flex-1 flex-col justify-center pt-12 pb-16 lg:pt-16 lg:pb-20">
              {header}
              <form
                onSubmit={submit}
                className="mx-auto mt-8 w-full max-w-3xl"
                noValidate
              >
                {(enabled === false || unavailable) && (
                  <p className="mb-4 text-center text-sm text-pretty text-muted">
                    {t(unavailable ? "unavailable" : "closed")}
                  </p>
                )}
                <fieldset
                  disabled={enabled !== true || busy}
                  className="min-w-0 space-y-3"
                >
                  <AddressBar
                    t={t}
                    initial={search.get("url") ?? ""}
                    category={category}
                    categories={categories}
                    groups={taxonomy.groups ?? []}
                    labels={taxonomy.labels ?? {}}
                    locale={locale}
                    max={maxUrls}
                    onCategory={setCategory}
                    onPages={(list, ok) => {
                      setPages(list);
                      setPagesOk(ok);
                    }}
                    leaving={busy}
                  >
                    {/* A round send button, as a chat composer's; its words are its name and tooltip. */}
                    <button
                      type="submit"
                      className="btn-primary size-10 min-h-10 shrink-0 rounded-full p-0 aria-busy:cursor-progress aria-busy:opacity-100"
                      disabled={!pagesOk || !token}
                      aria-busy={busy || undefined}
                      aria-label={busy ? t("starting") : t("submit")}
                      title={busy ? t("starting") : t("submit")}
                    >
                      {busy ? (
                        <LoaderCircle
                          className="size-5 animate-spin motion-reduce:animate-none"
                          aria-hidden
                        />
                      ) : (
                        <ArrowUp className="size-5" aria-hidden />
                      )}
                    </button>
                  </AddressBar>
                  {/* Three facts, each with its own icon rather than a tick on each (owner's pick C3, 5 Nov 2026), with
                      more room above them (owner, 5 Nov 2026). */}
                  <ul className="flex flex-wrap justify-center gap-x-6 gap-y-1.5 pt-3 text-sm text-muted lg:pt-5">
                    {(
                      [
                        [Tag, "factFree"],
                        [Globe, "factPublic"],
                        [Clock, "factTime"],
                      ] as const
                    ).map(([Icon, k]) => (
                      <li key={k} className="inline-flex items-center gap-1.5">
                        <Icon
                          className="size-[15px] text-primary/85"
                          aria-hidden
                        />
                        {t(k)}
                      </li>
                    ))}
                  </ul>
                  {/* A token is good for one test: a new one after each start (owner, 6 Nov 2026). */}
                  {enabled && (
                    <Turnstile
                      key={`${run}:${retry}`}
                      onToken={setToken}
                      className="flex justify-center empty:hidden"
                    />
                  )}
                  {error && (
                    <p className="text-center text-sm text-ink" role="alert">
                      {error}
                    </p>
                  )}
                </fieldset>
              </form>
              {ask}
              {links}
            </div>
          </div>
        </section>
      )}

      {/* A plain block around `frame`: the root is a flex column, which would size `frame` (content-box,
          auto margins) to its widest line instead of the page's width. */}
      {id && (
        <div>
          <div className="frame py-12 lg:py-16">
            {/* The run as a pipeline of stations, kept above the result once it is done (owner, 6 Nov 2026). */}
            {pipeline}

            {teaser && state && (
              <div className="mt-14 max-md:mt-10">
                <Result
                  teaser={teaser}
                  state={state}
                  t={tr}
                  num={num}
                  id={id}
                  locale={locale}
                  category={categoryLabel}
                  onReset={reset}
                />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
