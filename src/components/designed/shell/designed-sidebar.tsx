import Image from "next/image";
import Link from "next/link";
import { asset } from "@/lib/cdn";
import { designedHref, designedText } from "../t";
import {
  ArrowUpRight,
  BookOpen,
  ClipboardCheck,
  LifeBuoy,
  Plug,
  Settings,
  Sparkles,
  Tag,
  type LucideIcon,
} from "lucide-react";
import { renderLocale } from "@/i18n/render-locale";
import { SIGNIN_URL } from "@/lib/constants";
import { docsUrl } from "@/lib/site";
import { DesignedLocaleMenu } from "./designed-locale-switch";
import { DesignedThemeSwitch } from "./designed-theme-switch";
import { SidebarToggle } from "./sidebar-link";

/** The sidebar's logo row; closed to the rail, the mark stands in for the logo. */
function SidebarTop() {
  const t = designedText("shell.designed-header");
  return (
    <div
      data-side-row
      className="flex h-14 shrink-0 items-center justify-between pr-3 pl-5"
    >
      <Link
        href={designedHref("/en")}
        aria-label="Pulse home"
        data-rail-hide
        className="hit-area"
      >
        <Image
          src={asset("brand/logo-v2.webp")}
          alt="Pulse"
          width={84}
          height={28}
          className="h-7 w-auto theme-dark:hidden"
          priority
        />
        <Image
          src={asset("brand/logo-white-v2.webp")}
          alt="Pulse"
          width={84}
          height={28}
          className="hidden h-7 w-auto theme-dark:inline"
          aria-hidden="true"
        />
      </Link>
      {/* On the rail the mark stands in for the logo, as the merchant portal's does. */}
      <Link
        href={designedHref("/en")}
        aria-label="Pulse home"
        data-rail-only
        className="hit-area"
      >
        <Image
          src="/pulse-mark.png"
          alt=""
          width={28}
          height={28}
          className="size-7"
        />
      </Link>
      <SidebarToggle close={t("closeSidebar")} open={t("openSidebar")} />
    </div>
  );
}

type Row = {
  key: string;
  href: string;
  icon: LucideIcon;
  /** Opens in a new tab, marked with an arrow, so the audit on this page stays. */
  away?: boolean;
};

/** The guest's places, after ChatGPT's signed-out sidebar (owner, 4 Dec 2026). */
const ROWS: Row[] = [
  { key: "sideProducts", href: "/en/overview", icon: Sparkles },
  { key: "sideIntegrations", href: "/en/integrations", icon: Plug },
  { key: "sideAudit", href: "/en/contact", icon: ClipboardCheck },
  { key: "sidePricing", href: "/en/pricing", icon: Tag, away: true },
  { key: "sideDocs", href: "", icon: BookOpen, away: true },
  { key: "sideHelp", href: "/en/contact", icon: LifeBuoy, away: true },
];

const row =
  "flex h-9 items-center gap-2.5 rounded-[10px] px-2.5 text-sm font-medium text-ink hover:bg-surface-1";

/**
 * The homepage's sidebar (owner, 3 Dec 2026; rows added 4 Dec after ChatGPT's): the logo, New audit, the
 * guest's places (products, integrations, the human-run audit, then pricing, docs and help in a new tab),
 * Settings (theme and language), and at the foot a card that asks the guest to log in.
 */
export function HomeSidebar() {
  const t = designedText("shell.designed-header");
  const h = designedText("catalogueTest.page");
  const vi = renderLocale() === "vi";
  const hrefOf = (r: Row) =>
    r.key === "sideDocs" ? docsUrl(vi ? "/vi" : "/") : designedHref(r.href);
  return (
    <aside
      aria-label="Main"
      data-site-sidebar
      className="sticky top-0 z-40 hidden h-svh w-66 shrink-0 flex-col border-r border-line bg-surface-0 font-display transition-[width] duration-150 ease-out-soft motion-reduce:transition-none xl:flex"
    >
      <SidebarTop />
      <nav className="grid flex-1 content-start gap-0.5 overflow-y-auto px-3 pt-2">
        <a
          href={designedHref("/en")}
          title={h("newAudit")}
          data-side-item
          aria-current="page"
          className={`${row} mb-2 bg-surface-1`}
        >
          <svg className="size-4 shrink-0 text-primary" aria-hidden="true">
            <use href="#i-plus" />
          </svg>
          <span data-rail-hide>{h("newAudit")}</span>
        </a>
        {ROWS.map((r) => (
          <a
            key={r.key}
            href={hrefOf(r)}
            title={h(r.key)}
            data-side-item
            {...(r.away && { target: "_blank", rel: "noopener noreferrer" })}
            className={`group ${row}`}
          >
            <r.icon className="size-4 shrink-0 text-muted" aria-hidden="true" />
            <span data-rail-hide className="flex-1">
              {h(r.key)}
            </span>
            {r.away && (
              <>
                <ArrowUpRight
                  data-rail-hide
                  className="size-4 text-muted group-hover:text-ink"
                  aria-hidden="true"
                />
                <span className="sr-only"> {h("newTab")}</span>
              </>
            )}
          </a>
        ))}
        <details data-rail-hide className="group/set">
          <summary className={`${row} cursor-pointer list-none`}>
            <Settings
              className="size-4 shrink-0 text-muted"
              aria-hidden="true"
            />
            {h("sideSettings")}
          </summary>
          <div className="mt-1 mb-2 grid gap-3 rounded-xl border border-line bg-card p-3 text-sm text-ink">
            <div className="flex items-center justify-between gap-3">
              {h("sideTheme")}
              <DesignedThemeSwitch label={t("themeDark")} />
            </div>
            <div className="flex items-center justify-between gap-3">
              {h("sideLanguage")}
              <DesignedLocaleMenu heading={t("44")} current={renderLocale()} />
            </div>
          </div>
        </details>
      </nav>
      <div className="border-t border-line p-3">
        <div data-rail-hide className="grid gap-2 p-2">
          <p className="text-base font-semibold text-ink">
            {h("sideCardTitle")}
          </p>
          <p className="text-sm leading-snug text-muted">{h("sideCardBody")}</p>
          <a href={SIGNIN_URL} className="btn-primary mt-2 w-full">
            {h("sideLogin")}
          </a>
        </div>
        <a
          href={SIGNIN_URL}
          title={h("sideLogin")}
          data-side-item
          data-rail-only
          className={row}
        >
          <svg className="size-4 shrink-0 text-muted" aria-hidden="true">
            <use href="#i-user-round" />
          </svg>
        </a>
      </div>
    </aside>
  );
}
