"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

/** When a page cannot load its data (the website API is down, say): say so and offer to try again. */
export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  const t = useTranslations("Error");
  return (
    <main className="mx-auto flex w-full max-w-[1448px] flex-1 flex-col items-start gap-3 px-6 py-16">
      <h1 className="text-[28px] font-black">{t("title")}</h1>
      <p className="text-muted-foreground">{t("body")}</p>
      <div className="mt-2 flex items-center gap-5 text-[13px] font-medium">
        <button type="button" onClick={() => retry()} className="text-primary-text hover:underline">
          {t("retry")}
        </button>
        <Link href="/" className="text-primary-text">
          {t("backHome")}
        </Link>
      </div>
    </main>
  );
}
