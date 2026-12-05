import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { MoversBoard } from "@/components/movers/movers-board";
import { getMoversDates, getMoversDay } from "@/lib/api/movers";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Movers");
  return { title: t("title") };
}

export default async function MoversPage() {
  const [day, dates] = await Promise.all([getMoversDay(await getLocale()), getMoversDates()]);
  if (!day) throw new Error("the latest trading day has no boards");

  return (
    <main className="mx-auto w-full max-w-[1448px] flex-1 px-6 pt-7 pb-6">
      <MoversBoard initialDay={day} dates={dates} renderedAt={day.generatedAt} />
    </main>
  );
}
