import { getTranslations } from "next-intl/server";
import { PlaceholderPage } from "@/components/layout/placeholder-page";

export default async function NotFound() {
  const t = await getTranslations("NotFound");
  return <PlaceholderPage title={t("title")} body={t("body")} backLabel={t("backHome")} />;
}
