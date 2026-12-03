import { designedText } from "../t";
import { siteMore, siteNav } from "../shell/designed-sidebar";

/**
 * Every page of the site as a grid under the bar (owner's sketch, 3 Dec 2026), the same groups and
 * labels as the sidebar elsewhere. Each opens in a new tab, so the audit on this page stays where it is
 * and the page opened keeps the site's usual navigation.
 */
export function HomeLinks() {
  const t = designedText("catalogueTest.page");
  const groups = siteNav();
  // The closing links (pricing, opensource, developers) join the last group, as the sidebar ends with them.
  const last = groups.length - 1;
  return (
    <nav
      aria-label={t("linksLabel")}
      className="mx-auto mt-14 grid w-full max-w-4xl gap-x-10 gap-y-9 text-left sm:grid-cols-2 lg:mt-20 lg:grid-cols-3"
    >
      {groups.map((g, i) => (
        <div key={g.title}>
          <h2 className="text-sm font-semibold text-ink">{g.title}</h2>
          <ul className="mt-3 grid gap-2">
            {(i === last ? [...g.items, ...siteMore()] : g.items).map((l) => (
              <li key={l.href}>
                <a
                  href={l.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group inline-flex items-center gap-1.5 text-[0.9375rem] text-muted underline-offset-4 hover:text-ink hover:underline"
                >
                  {l.label}
                  <svg
                    className="size-3.5 -rotate-45 text-primary/85 transition-transform duration-150 ease-out-soft group-hover:translate-x-0.5"
                    aria-hidden="true"
                  >
                    <use href="#i-arrow-right" />
                  </svg>
                  <span className="sr-only">{t("newTab")}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}
