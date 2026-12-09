import { RedirectToSignIn, redirectMetadata } from "../RedirectToSignIn";
import { APP_PATHS, appUrl } from "@/lib/site";

interface PageProps {
  params: Promise<{ locale: string }>;
}

/** Sign-in is the dashboard's page now (merchant sign-in FR-15). */
export async function generateMetadata({ params }: PageProps) {
  return redirectMetadata((await params).locale, "/signin");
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
