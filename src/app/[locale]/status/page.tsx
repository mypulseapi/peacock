import { getTranslations } from "next-intl/server";
import { prepareLocale } from "@/i18n/render-locale";
import { buildAlternates } from "@/lib/seo";
import StatusPage from "./StatusPageClient";

interface PageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: PageProps) {
  const { locale } = await params;
  prepareLocale(locale);
  const t = await getTranslations({ locale, namespace: "status.meta" });

  return {
    title: t("title"),
    description: t("description"),
    // Unpublished 2026-12-03 (BUG-32): sample figures, no live monitoring behind it yet.
    robots: { index: false },
    alternates: buildAlternates(locale, "/status"),
  };
}

export default async function Page({ params }: PageProps) {
  const { locale } = await params;
  // Static rendering. Without this next-intl resolves the locale from `headers()`, and
  // `output: "export"` has no request to read: the page fails to prerender with
  // `dynamic = "error"`. Calling it in `generateMetadata` alone is not enough -- that runs in
  // its own scope, so the page body still falls back to the dynamic path.
  prepareLocale(locale);

  // No PageSchema: check:seo fails JSON-LD on a noindex page.
  return <StatusPage />;
}
