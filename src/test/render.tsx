import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import type { ReactElement } from "react";
import en from "../../messages/en.json";
import zh from "../../messages/zh.json";
import type { Locale } from "@/i18n/routing";

const MESSAGES = { zh, en };

/** Renders a client component the way the app does: with translations and a fresh query client. */
export function renderWithProviders(ui: ReactElement, { locale = "zh" }: { locale?: Locale } = {}) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <NextIntlClientProvider locale={locale} messages={MESSAGES[locale]} timeZone="America/New_York">
      <QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>
    </NextIntlClientProvider>,
  );
}
