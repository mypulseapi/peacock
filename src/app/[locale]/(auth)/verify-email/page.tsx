import { RedirectToSignIn, redirectMetadata } from "../RedirectToSignIn";
import { APP_PATHS, appUrl } from "@/lib/site";

interface PageProps {
  params: Promise<{ locale: string }>;
}

/** Retired; lands on the dashboard's sign-in page. */
export async function generateMetadata({ params }: PageProps) {
  return redirectMetadata((await params).locale, "/verify-email");
}

export default async function Page({ params }: PageProps) {
  const { locale } = await params;
  return (
    <RedirectToSignIn
      locale={locale}
      target={appUrl(APP_PATHS.signIn, locale)}
    />
  );
}
