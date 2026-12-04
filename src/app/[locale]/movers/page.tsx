import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { PlaceholderPage } from "@/components/layout/placeholder-page";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Placeholder");
  return { title: t("moversTitle") };
}

export default async function MoversPage() {
  const t = await getTranslations("Placeholder");
  return <PlaceholderPage title={t("moversTitle")} body={t("moversBody")} backLabel={t("backHome")} />;
}
