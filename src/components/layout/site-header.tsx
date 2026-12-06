import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { FEATURES } from "@/lib/features";
import { HeaderSearch } from "./header-search";
import { LocaleLink, LocaleSwitch } from "./locale-switch";
import { Logo } from "./logo";
import { MainNav, NavLinks } from "./main-nav";

export async function SiteHeader() {
  const t = await getTranslations("Header");

  return (
    <header className="border-b border-border">
      <div className="mx-auto flex min-h-[60px] max-w-[1448px] flex-wrap items-center gap-7 px-6">
        <Link
          href="/"
          aria-label={t("home")}
          className="flex items-center gap-2.5 text-foreground hover:no-underline"
        >
          <Logo />
          <span className="text-[21px] font-black tracking-[1px]">{t("brand")}</span>
        </Link>
        {/* The pathname of dynamic routes (/stock/[ticker]) is only known per request: stream it in. */}
        <Suspense fallback={<NavLinks pathname={null} />}>
          <MainNav />
        </Suspense>
        <div className="flex flex-[1_1_240px] flex-wrap items-center justify-end gap-2.5 py-2.5">
          <HeaderSearch />
          <Suspense fallback={<LocaleLink pathname="/" />}>
            <LocaleSwitch />
          </Suspense>
          {/* Sign-in (Clerk) is not wired up yet, so version 1 leaves the button out. */}
          {FEATURES.signIn ? (
            <Button type="button" size="pill">
              {t("login")}
            </Button>
          ) : null}
        </div>
      </div>
    </header>
  );
}
