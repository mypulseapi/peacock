import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { prepareLocale } from "@/i18n/render-locale";
import { docsUrl } from "@/lib/site";

interface PageProps {
  params: Promise<{ locale: string }>;
}

/**
 * /integrations forwards to the developer handbook (2026-12-03, BUG-33).
 *
 * The page it replaced listed platform apps, plugins and one-click installs that do not exist.
 * Same shape as /docs: noindex, forwarding at once, with a link for anyone without scripts.
 * Out of the sitemap and out of the assistant's index, so nothing public repeats the old claims.
 */
export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { locale } = await params;
  prepareLocale(locale);
  const t = await getTranslations({ locale, namespace: "integrations" });
  return {
    title: t("title"),
    robots: { index: false, follow: true },
    alternates: { canonical: docsUrl(locale === "vi" ? "/vi" : "/") },
  };
}

export default async function Page({ params }: PageProps) {
  const { locale } = await params;
  prepareLocale(locale);
  const t = await getTranslations({ locale, namespace: "integrations" });
  const target = docsUrl(locale === "vi" ? "/vi" : "/");
  return (
    <section className="frame py-32 text-center">
      <script
        dangerouslySetInnerHTML={{
          __html: `location.replace(${JSON.stringify(target)})`,
        }}
      />
      <h1 className="text-title">{t("title")}</h1>
      <a href={target} className="btn-primary mt-8 inline-flex">
        {t("link")}
      </a>
    </section>
  );
}
