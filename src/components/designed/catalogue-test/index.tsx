/**
 * Test My Catalogue: the homepage since 2026-11-04 (owner: "just this design", Pingdom's speed
 * test, the face of thepulseapi.com), and still at `/test-my-catalogue` for links already sent.
 *
 * One task on the screen (owner's sketch, 3 Dec 2026): the heading, the bar, and every page of the site as
 * a grid of links under it. A visitor runs the audit without signing in; the run and the result replace
 * the bar, and signing in shows the full result. Nothing else follows on the page.
 */
import en from "../../../../messages/designed.en.json";
import { designedHref, designedText } from "../t";
import { renderLocale } from "@/i18n/render-locale";
import { ArrowRight } from "lucide-react";
import { CatalogueTest } from "./catalogue-test";
import { HomeLinks } from "./home-links";
import { StatsCounter } from "./stats-counter";
import { Storefront } from "./storefront";

export function CatalogueTestPage() {
  const t = designedText("catalogueTest.page");
  const labels = Object.fromEntries(
    Object.keys(en.catalogueTest.page).map((k) => [k, t(k)]),
  );
  const header = (
    <div key="header" className="mx-auto flex w-full max-w-3xl justify-center">
      {/* The storefront Pulse reads stands in for the greeting, which stays for screen readers (owner, 10 Dec 2026). */}
      <h1 className="sr-only">{t("title")}</h1>
      <Storefront
        pauseLabel={t("storefrontPause")}
        playLabel={t("storefrontPlay")}
      />
    </div>
  );
  const ask = (
    <p
      key="ask"
      className="mt-6 text-center text-[0.9375rem] text-pretty text-muted"
    >
      {t("askLead")}{" "}
      <a
        href={designedHref("/en/contact")}
        // A new tab, as the cards under it: the audit on this page stays (owner, 4 Dec 2026).
        target="_blank"
        rel="noopener noreferrer"
        className="group font-medium text-primary underline-offset-4 hover:underline"
      >
        {t("ctaButton")}
        <span className="sr-only"> {t("newTab")}</span>
        <ArrowRight
          className="ml-0.5 inline size-3.5 align-[-2px] transition-transform duration-200 ease-out-soft group-hover:translate-x-0.5"
          aria-hidden
        />
      </a>
    </p>
  );

  return (
    <>
      {/* The test alone fills the first screen under the header (68px and its 1px border); the counts sit
          at its foot, hidden until they load so no empty strip shows. */}
      <div className="flex min-h-[calc(100svh-4.25rem-1px)] flex-col bg-card xl:min-h-svh">
        <div className="flex flex-1 flex-col justify-center">
          <CatalogueTest
            labels={labels}
            locale={renderLocale()}
            header={header}
            ask={ask}
            links={<HomeLinks />}
          />
        </div>
        <div className="hidden border-t border-line has-[dl]:block">
          <div className="frame py-4">
            <StatsCounter labels={labels} locale={renderLocale()} />
          </div>
        </div>
      </div>
    </>
  );
}
