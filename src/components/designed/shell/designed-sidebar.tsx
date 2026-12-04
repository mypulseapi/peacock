import Image from "next/image";
import Link from "next/link";
import { asset } from "@/lib/cdn";
import { designedHref, designedText } from "../t";
import { SIGNIN_URL } from "@/lib/constants";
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

/**
 * The homepage's sidebar (owner's sketch, 3 Dec 2026): the logo, New audit, and Login at the foot. The
 * pages themselves are three cards under the bar (`home-links.tsx`); every other page has the navbar.
 */
export function HomeSidebar() {
  const t = designedText("shell.designed-header");
  const h = designedText("catalogueTest.page");
  return (
    <aside
      aria-label="Main"
      data-site-sidebar
      className="sticky top-0 z-40 hidden h-svh w-66 shrink-0 flex-col border-r border-line bg-surface-0 font-display transition-[width] duration-150 ease-out-soft motion-reduce:transition-none xl:flex"
    >
      <SidebarTop />
      <div className="flex-1 px-3 pt-2">
        <a
          href={designedHref("/en")}
          title={h("newAudit")}
          data-side-item
          className="btn-secondary min-h-10 w-full justify-start rounded-[10px] px-2.5"
        >
          <svg className="size-4 shrink-0 text-primary" aria-hidden="true">
            <use href="#i-plus" />
          </svg>
          <span data-rail-hide>{h("newAudit")}</span>
        </a>
      </div>
      <div className="border-t border-line p-3">
        <a
          href={SIGNIN_URL}
          title={t("46")}
          data-side-item
          className="flex h-9 items-center gap-2.5 rounded-[10px] px-2.5 text-sm font-medium text-ink hover:bg-surface-1"
        >
          <svg className="size-4 shrink-0 text-muted" aria-hidden="true">
            <use href="#i-user-round" />
          </svg>
          <span data-rail-hide>{t("46")}</span>
        </a>
      </div>
    </aside>
  );
}
