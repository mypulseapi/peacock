import Image from "next/image";
import Link from "next/link";
import { asset } from "@/lib/cdn";
import { designedHref, designedText } from "../t";
import { APP_PATHS, appUrl } from "@/lib/site";
import { renderLocale } from "@/i18n/render-locale";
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

const row =
  "flex h-9 items-center gap-2.5 rounded-[10px] px-2.5 text-sm font-medium text-ink hover:bg-surface-1";

/**
 * The homepage's sidebar (owner, 3 Dec 2026): the logo, New audit, and at the foot a card that asks the
 * guest to log in (4 Dec). Rows after ChatGPT's were tried the same day and all taken out by the owner.
 */
export function HomeSidebar() {
  const h = designedText("catalogueTest.page");
  const signIn = appUrl(APP_PATHS.signIn, renderLocale());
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
          className={`${row} bg-surface-1`}
        >
          <svg className="size-4 shrink-0 text-primary" aria-hidden="true">
            <use href="#i-plus" />
          </svg>
          <span data-rail-hide>{h("newAudit")}</span>
        </a>
      </nav>
      <div className="border-t border-line p-3">
        <div data-rail-hide className="grid gap-2 p-2">
          <p className="text-base font-semibold text-ink">
            {h("sideCardTitle")}
          </p>
          <p className="text-sm leading-snug text-muted">{h("sideCardBody")}</p>
          <a href={signIn} className="btn-primary mt-2 w-full">
            {h("sideLogin")}
          </a>
        </div>
        <a
          href={signIn}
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
