import Image from "next/image";
import Link from "next/link";
import { asset } from "@/lib/cdn";
import { designedHref, designedText } from "../t";
import { SIGNIN_URL } from "@/lib/constants";
import { AGENTS, GOALS, STOREFRONT } from "./designed-header";
import { SidebarGroup, SidebarLink, SidebarToggle } from "./sidebar-link";

type Item = { href: string; label: string; icon: string; external?: boolean };

export type NavGroup = {
  title: string;
  icon: string;
  open?: boolean;
  items: Item[];
};

/**
 * Every page by group, as the sidebar lists them and the homepage's link grid repeats them
 * (`home-links.tsx`), so the two never disagree.
 */
export function siteNav(): NavGroup[] {
  const t = designedText("shell.designed-header");
  const item = (href: string, label: string, icon: string): Item => ({
    href: designedHref(href),
    label,
    icon,
  });

  return [
    {
      title: t("48"),
      icon: "i-clipboard-check",
      open: true,
      items: [
        item("/en/product/decision-audit", t("49"), "i-clipboard-check"),
        item("/en/product/decision-verification", t("50"), "i-compare"),
        item("/en/product/decision-monitor", t("51"), "i-bell-ring"),
        item("/en/product/return-verification", t("returnName"), "i-undo"),
        item("/en/product/visual-evidence", t("visualName"), "i-image"),
        item("/en/product/promotion-audit", t("promotionName"), "i-chart-pie"),
      ],
    },
    {
      title: t("storefront"),
      icon: "i-user-search",
      items: STOREFRONT.map((p) => item(p.href, t(`${p.key}Name`), p.icon)),
    },
    {
      title: t("agentsHeading"),
      icon: "i-terminal",
      items: AGENTS.map((p) => item(p.href, t(`${p.key}Name`), p.icon)),
    },
    {
      title: t("industriesHeading"),
      icon: "i-factory",
      items: [
        item("/en/industries/ecommerce", t("53"), "i-cart"),
        item("/en/industries/fmcg", t("54"), "i-basket"),
        item("/en/industries/technology", t("55"), "i-cpu"),
        item("/en/industries/furniture", t("56"), "i-sofa"),
        item("/en/industries/cosmetics", t("57"), "i-sparkles"),
        item("/en/industries/distribution", t("58"), "i-factory"),
      ],
    },
    {
      title: t("goalsHeading"),
      icon: "i-trending-up",
      items: GOALS.map((p) => item(p.href, t(`${p.key}Name`), p.icon)),
    },
    {
      title: t("59"),
      icon: "i-flask",
      items: [
        item("/en/research", t("61"), "i-flask"),
        item("/en/about", t("62"), "i-user-round"),
      ],
    },
  ];
}

/** The pages after the groups: pricing, opensource, and the developer site, which is another host. */
export function siteMore(): Item[] {
  const t = designedText("shell.designed-header");
  return [
    { href: designedHref("/en/pricing"), label: t("63"), icon: "i-briefcase" },
    {
      href: designedHref("/en/opensource"),
      label: t("opensource"),
      icon: "i-github",
    },
    {
      href: "https://developer.thepulseapi.com/",
      label: t("60"),
      icon: "i-terminal",
      external: true,
    },
  ];
}

/** The logo row both sidebars open with; closed to the rail, the mark stands in for the logo. */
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
 * The desktop navigation from `xl`, as a chat-style sidebar (logo, then every page by group), closing
 * to a rail of icons. Below `xl` the header's phone menu carries the same links. Same pages and
 * labels as the header, so the two never disagree.
 */
export function DesignedSidebar() {
  const t = designedText("shell.designed-header");
  const groups = siteNav();

  return (
    <aside
      aria-label="Main"
      data-site-sidebar
      className="sticky top-0 z-40 hidden h-svh w-66 shrink-0 flex-col border-r border-line bg-surface-0 font-display transition-[width] duration-150 ease-out-soft motion-reduce:transition-none xl:flex"
    >
      <SidebarTop />

      <nav className="flex-1 overflow-x-hidden overflow-y-auto overscroll-contain px-3 pb-4 [scrollbar-width:thin]">
        {groups.map((g) => (
          <SidebarGroup
            key={g.title}
            title={g.title}
            icon={g.icon}
            open={g.open}
            hrefs={g.items.map((i) => i.href)}
          >
            {g.items.map((i) => (
              <li key={i.href}>
                <SidebarLink href={i.href} icon={i.icon}>
                  {i.label}
                </SidebarLink>
              </li>
            ))}
          </SidebarGroup>
        ))}
        <ul className="mt-3 grid gap-0.5 border-t border-line pt-3">
          {siteMore().map((i) => (
            <li key={i.href}>
              {i.external ? (
                <a
                  href={i.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={i.label}
                  data-side-item
                  className="flex h-9 items-center gap-2.5 rounded-[10px] px-2.5 text-sm font-medium text-ink hover:bg-surface-1"
                >
                  <svg
                    className="size-4 shrink-0 text-muted"
                    aria-hidden="true"
                  >
                    <use href={`#${i.icon}`} />
                  </svg>
                  <span data-rail-hide>{i.label}</span>
                  <svg
                    data-rail-hide
                    className="ml-auto size-3.5 -rotate-45 text-muted"
                    aria-hidden="true"
                  >
                    <use href="#i-arrow-right" />
                  </svg>
                </a>
              ) : (
                <SidebarLink href={i.href} icon={i.icon}>
                  {i.label}
                </SidebarLink>
              )}
            </li>
          ))}
        </ul>
      </nav>

      {/* The visitor's corner, where the prototype has the account: sign in, and the one ask. */}
      <div className="grid gap-2 border-t border-line p-3">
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
        <Link
          href={designedHref("/en/contact")}
          title={t("47")}
          data-side-cta
          className="btn-primary min-h-10 rounded-full text-sm"
        >
          <span data-rail-hide>{t("47")}</span>
          <svg data-rail-only className="size-4" aria-hidden="true">
            <use href="#i-message-circle" />
          </svg>
        </Link>
      </div>
    </aside>
  );
}

/**
 * The homepage's sidebar (owner's sketch, 3 Dec 2026): the logo, New audit, and Login at the foot. The
 * pages themselves are the link grid under the bar (`home-links.tsx`), each opening in a new tab.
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
