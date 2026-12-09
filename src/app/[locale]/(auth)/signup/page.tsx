import { RedirectToSignIn, redirectMetadata } from "../RedirectToSignIn";
import { APP_PATHS, appUrl } from "@/lib/site";

interface PageProps {
  params: Promise<{ locale: string }>;
}

/** Create account, a mode of the dashboard's sign-in page (FR-15). */
export async function generateMetadata({ params }: PageProps) {
  return redirectMetadata((await params).locale, "/signup");
}

export default async function Page({ params }: PageProps) {
  const { locale } = await params;
  return (
    <RedirectToSignIn
      locale={locale}
      target={appUrl(APP_PATHS.signUp, locale)}
    />
  );
}
