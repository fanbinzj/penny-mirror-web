import { getTranslations } from "next-intl/server";
import { PreferenceControls } from "./preference-controls";

/** Where the chart library's licence asks the attribution to link. */
export const TRADINGVIEW_URL = "https://www.tradingview.com/";

/**
 * The disclaimer, the chart library's attribution and the display switches, on every page.
 *
 * The price charts use TradingView Lightweight Charts (Apache-2.0), whose licence asks for the
 * attribution notice from its NOTICE file and a link to tradingview.com on a page the readers see. The
 * charts do not show the library's logo (`attributionLogo: false`), so the footer carries both. The
 * notice is the NOTICE file's two lines, word for word, except that its "(с)" is written with a Latin c.
 */
export async function SiteFooter() {
  const t = await getTranslations("Footer");

  return (
    <footer className="mt-6 border-t border-border">
      <div className="mx-auto flex max-w-[1448px] flex-wrap items-center justify-between gap-x-8 gap-y-3 p-6 text-xs leading-[1.7] text-muted-foreground">
        <div className="flex max-w-[760px] flex-col gap-1">
          <p>{t("disclaimer")}</p>
          <p>
            {t.rich("chartCredit", {
              link: (url) => (
                <a href={TRADINGVIEW_URL} target="_blank" rel="noopener" className="underline underline-offset-2 hover:text-foreground">
                  {url}
                </a>
              ),
            })}
          </p>
        </div>
        <PreferenceControls />
      </div>
    </footer>
  );
}
