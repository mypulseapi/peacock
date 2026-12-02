import { prepareLocale } from "@/i18n/render-locale";
import { VerifyDomainPage } from "@/components/designed/verify-domain";
import { designedText } from "@/components/designed/t";

interface PageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: PageProps) {
  const { locale } = await params;
  prepareLocale(locale);
  const t = designedText("verifyDomain");
  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
    // One request, opened from an email: not a page for search.
    robots: { index: false, follow: false },
    alternates: { canonical: `/${locale}/verify-domain` },
  };
}

export default async function Page({ params }: PageProps) {
  const { locale } = await params;
  prepareLocale(locale);
  return <VerifyDomainPage />;
}
