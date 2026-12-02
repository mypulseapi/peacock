import en from "../../../../messages/designed.en.json";
import { designedText } from "../t";
import { RECORD_LABELS } from "../catalogue-test/labels";
import { VerifyDomainRequest } from "./request";

/**
 * The public page a developer opens from the email a merchant asked us to send. It carries no
 * data of its own: the request is read in the browser from `?id=`, so one static page serves every
 * request. Its record and Copy buttons use the homepage card's labels.
 */
export function VerifyDomainPage() {
  const t = designedText("verifyDomain");
  const card = designedText("catalogueTest.page");
  const labels = {
    ...Object.fromEntries(Object.keys(en.verifyDomain).map((k) => [k, t(k)])),
    ...Object.fromEntries(RECORD_LABELS.map((k) => [k, card(k)])),
  };
  return (
    <div className="frame py-12 lg:py-16">
      <div className="mx-auto w-full max-w-2xl">
        <h1 className="text-hero text-balance [--text-hero:1.75rem]">
          {t("title")}
        </h1>
        <VerifyDomainRequest labels={labels} />
      </div>
    </div>
  );
}
