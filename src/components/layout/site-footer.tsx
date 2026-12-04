import { getTranslations } from "next-intl/server";
import { PreferenceControls } from "./preference-controls";

export async function SiteFooter() {
  const t = await getTranslations("Footer");

  return (
    <footer className="mt-6 border-t border-border">
      <div className="mx-auto flex max-w-[1448px] flex-wrap items-center justify-between gap-x-8 gap-y-3 p-6 text-xs leading-[1.7] text-muted-foreground">
        <p className="max-w-[760px]">{t("disclaimer")}</p>
        <PreferenceControls />
      </div>
    </footer>
  );
}
