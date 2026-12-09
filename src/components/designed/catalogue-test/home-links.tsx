import { renderLocale } from "@/i18n/render-locale";
import { docsUrl } from "@/lib/site";
import { designedHref, designedText } from "../t";

/**
 * Three cards under the bar (owner, 4 Dec 2026, after a reference of an assistant's home: an icon, a
 * title, one grey line), in place of every page as a grid: the products, the developer handbook and
 * pricing. Each opens in a new tab, so the audit on this page stays where it is; the page opened has the
 * site's navbar.
 */
export function HomeLinks() {
  const t = designedText("catalogueTest.page");
  const links = [
    { href: designedHref("/en/overview"), key: "Products", icon: "i-sparkles" },
    {
      href: docsUrl(renderLocale() === "vi" ? "/vi" : "/"),
      key: "Docs",
      icon: "i-terminal",
    },
    { href: designedHref("/en/pricing"), key: "Pricing", icon: "i-chart-pie" },
  ];
  return (
    <nav
      aria-label={t("linksLabel")}
      className="mx-auto mt-8 w-full max-w-4xl text-left"
    >
      <ul className="grid gap-3 sm:grid-cols-3">
        {links.map((l) => (
          <li key={l.key}>
            <a
              href={l.href}
              target="_blank"
              rel="noopener noreferrer"
              className="group relative flex h-full flex-col rounded-2xl border border-line bg-card p-5 shadow-sm transition-colors duration-150 ease-out-soft hover:border-primary"
            >
              <svg className="size-6 text-ink" aria-hidden="true">
                <use href={`#${l.icon}`} />
              </svg>
              <svg
                className="absolute top-5 right-5 size-4 -rotate-45 text-muted transition-transform duration-150 ease-out-soft group-hover:translate-x-0.5 group-hover:text-primary"
                aria-hidden="true"
              >
                <use href="#i-arrow-right" />
              </svg>
              <span className="mt-6 text-base font-semibold text-ink">
                {t(`link${l.key}`)}
              </span>
              <span className="mt-1 text-sm leading-snug text-muted">
                {t(`link${l.key}Body`)}
              </span>
              <span className="sr-only">{t("newTab")}</span>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
