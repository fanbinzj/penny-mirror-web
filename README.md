# penny-mirror-web

The 妖镜 (Penny Mirror) website: US small-cap movers, up-or-down polls, replays and stats tools for Chinese-speaking retail investors. The data comes from the Kotlin / Spring Boot backend in [`penny_mirror`](https://github.com/fanbinzj/penny_mirror); until its API exists, the site runs on sample data.

Stack: Next.js 16 (App Router, Cache Components) · React 19 · TypeScript · Tailwind CSS 4 · shadcn/ui (Base UI) · TanStack Table / Query · next-intl · Vitest + Testing Library · Playwright.

## Run locally

Requires Node.js 22.22+, 24.15+ or 26+ (the test tooling needs these; the app itself runs on 20.9+).

```sh
npm install
npm run dev          # http://localhost:3000 (Chinese), http://localhost:3000/en (English)
```

In development, `?session=pre|regular|post|closed` previews the movers board in any market phase.

| Script | What it does |
| --- | --- |
| `npm run build` / `npm start` | Production build / server |
| `npm run lint` | ESLint |
| `npm run typecheck` | Generate route types, then `tsc` |
| `npm test` | Unit and component tests (Vitest, jsdom) |
| `npm run test:e2e` | End-to-end tests (Playwright) against a production build on port 3100, using the installed Google Chrome |

## Layout

```
messages/{zh,en}.json        UI text; both files must have the same keys (checked by a test)
src/app/[locale]/            pages; [locale] is the root layout (zh at "/", en at "/en")
src/app/api/                 /api/movers (polled by the home page), /api/strategy
src/components/home/         home page sections
src/components/ui/           shadcn/ui components, adjusted to the design (pill buttons, tag badges, segmented tabs)
src/lib/api/                 data access: types (draft API contract), server readers, browser client, mock/
src/lib/market/              US market sessions, NYSE holidays, movers board layout
src/proxy.ts                 next-intl locale routing
e2e/                         Playwright tests
```

## Conventions

- **Design source.** The home page implements the 首页 · 上一版 board (`Main-prev.dc.html`) of the 妖镜 首页与个股页 v2 design canvas, including its news-driven movers board (top-three cards, headline, ignition type, news score, found time, marks). The canvas also holds 首页 · 新版 (not used), 异动榜 and 个股页, the designs for the next pages. The draft's three themes (深色 / 浅色 / 黑金) and both colour schemes (绿涨红跌 / 红涨绿跌) are reader settings in the footer, stored in the `yj-theme` / `yj-updown` cookies.
- **Colours.** Use the tokens in `src/app/globals.css` (`bg-card`, `text-muted-foreground`, `text-primary-text`, …). Never hard-code a rising or falling colour: use `text-up` / `text-down` (and `bg-up-soft` / `bg-down-soft`), which follow the reader's setting.
- **Numbers and times.** Format through `src/lib/format.ts`: Chinese amounts use 万 / 亿, English ones K / M / B. Market times are US Eastern; the movers header also shows the reader's local time. Market data is delayed at least 15 minutes, and pages say so.
- **Data.** Pages read through `src/lib/api/*` (`'use cache'` with `cacheLife("minutes")`, so the home page regenerates about once a minute). Today these read `src/lib/api/mock`; when the backend API is ready, replace the mock calls there and keep the types in `src/lib/api/types.ts` in line with the API.
- **Market calendar.** `src/lib/market/calendar.ts` holds NYSE holidays and early closes for 2026–2028. Extend it yearly, or replace it once the backend serves the trading calendar.

## Not built yet

Sign-in (Clerk), the real backend API, the full movers page, the stock page, the replay page, generating statistics, saving strategies, and a mobile header design. The movers and stock routes show placeholders so links from the home page work.
