# penny-mirror-web

The 妖镜 (Penny Mirror) website: US small-cap movers, stock pages, up-or-down polls, replays and stats tools for Chinese-speaking retail investors. The data comes from the website API in [`penny_mirror_backend`](https://github.com/fanbinzj/penny_mirror_backend), specified in its [`docs/api.md`](https://github.com/fanbinzj/penny_mirror_backend/blob/develop/docs/api.md); until that API is running, the site runs on sample data.

Stack: Next.js 16 (App Router, Cache Components) · React 19 · TypeScript · Tailwind CSS 4 · shadcn/ui (Base UI) · TanStack Table / Query · TradingView Lightweight Charts · next-intl · Vitest + Testing Library · Playwright.

## Run locally

Requires Node.js 22.22+, 24.15+ or 26+ (the test tooling needs these; the app itself runs on 20.9+).

```sh
npm install
npm run dev          # http://localhost:3000 (Chinese), http://localhost:3000/en (English)
```

In development, `?phase=pre|regular|post|closed` previews the movers boards (home page and movers page) in any market phase.

| Script | What it does |
| --- | --- |
| `npm run build` / `npm start` | Production build / server |
| `npm run lint` | ESLint |
| `npm run typecheck` | Generate route types, then `tsc` |
| `npm test` | Unit and component tests (Vitest, jsdom) |
| `npm run test:e2e` | End-to-end tests (Playwright) against a production build on port 3100, using the installed Google Chrome |

## Run it on another machine

To show the site from another computer (a Mac Studio on the office network, say):

```sh
git clone -b develop https://github.com/fanbinzj/penny-mirror-web.git
cd penny-mirror-web
npm ci
npm run build
npm start            # or: npm start -- -p 8080
```

`-b develop` checks out the branch the site is built on; the default branch, `main`, holds only the first commit for now. In a clone that is already on `main`, run `git switch develop`. `npm start` listens on every network interface, so other devices reach it at `http://<that machine's IP>:3000` (the machine's firewall must allow it). The end-to-end tests drive the installed Google Chrome; without it, run `npx playwright install chrome` first.

## Pages

| Route | What it is |
| --- | --- |
| `/` | Home: the three movers boards (top ten each, with headlines), polls, replay, on this day, stats lab, AI strategy |
| `/movers` | The full 异动榜: every stock on a session's board, with filters (price, float, relative volume, stage), sorting, paging, CSV export and earlier trading days. The view lives in the URL (`?session=pre&stage=continuing&sort=price.desc&page=2&date=2026-11-30`) |
| `/stock/KRVX` | A stock page: price and chart (1D–All), news and SEC filings, reverse splits and renames, earnings and cash runway, discussion, up-or-down poll, key data, dilution radar, sector movers |

English lives under `/en` (`/en/movers`, `/en/stock/KRVX`). Stock pages for the day's top movers are built ahead of time; any other ticker renders on its first visit and is cached after that.

## Layout

```
messages/{zh,en}.json        UI text; both files must have the same keys (checked by a test)
src/app/[locale]/            pages; [locale] is the root layout (zh at "/", en at "/en")
src/app/api/                 /api/movers (home page polling), /api/movers/day, /api/stock/[ticker]/chart,
                             /api/stock/[ticker]/comments, /api/strategy
src/components/home/         home page sections
src/components/movers/       the movers page (board, full table, legend)
src/components/stock/        the stock page (header, chart, news, tables, discussion, sidebar)
src/components/ui/           shadcn/ui components, adjusted to the design (pill buttons, tag badges, segmented tabs)
src/lib/api/                 data access: types (draft API contract), server readers, browser client, mock/
src/lib/market/              US market sessions, trading days, NYSE holidays, movers board layout
src/proxy.ts                 next-intl locale routing
e2e/                         Playwright tests
```

## Conventions

- **Design source.** The pages implement the 妖镜 首页与个股页 v2 design canvas (Claude Design): the home page its 首页 · 上一版 board (`Main-prev.dc.html`, with the news-driven movers board), the movers page its 异动榜 board and the stock page its 个股页 board. 首页 · 新版 is not used. Where the drafts differ, the newer home board wins: the movers page also shows each stock's headline, news score and marks, and the 第二波 stage; the stock page is drawn for "XAAA" and implemented for KRVX (the same stock under its new ticker). Every page uses the home page's 1400px content width so the header lines up. The draft's three themes (深色 / 浅色 / 黑金) and both colour schemes (绿涨红跌 / 红涨绿跌) are reader settings in the footer, stored in the `yj-theme` / `yj-updown` cookies.
- **Colours.** Use the tokens in `src/app/globals.css` (`bg-card`, `text-muted-foreground`, `text-primary-text`, …). Never hard-code a rising or falling colour: use `text-up` / `text-down` (and `bg-up-soft` / `bg-down-soft`), which follow the reader's setting. Risk tags use `warn`, never up/down. The chart reads the same tokens at runtime.
- **Numbers and times.** Format through `src/lib/format.ts`: Chinese amounts and share counts use 万 / 亿, English ones K / M / B. Market times are US Eastern; the movers headers also show the reader's local time. Market data is delayed at least 15 minutes, and pages say so.
- **Data.** Pages read through `src/lib/api/*` (`'use cache'` with `cacheLife("minutes")`, so pages regenerate about once a minute). Today these read `src/lib/api/mock`: `movers.ts` (the design's top ten per session, a generated rest of the board, generated earlier days), `stock.ts` (KRVX from the design; any other ticker generated to agree with its rows on the boards) and `companies.ts`. When the backend API is ready, replace the mock calls there and keep the types in `src/lib/api/types.ts` in line with the API.
- **Reader choices.** Up-or-down picks (shared by the home page and stock pages) and the watchlist are kept in the browser's localStorage until sign-in exists. The comment box explains that posting needs an account instead of pretending to post.
- **Market calendar.** `src/lib/market/calendar.ts` holds NYSE holidays and early closes for 2026–2028. Extend it yearly, or replace it once the backend serves the trading calendar.

## Not built yet

Sign-in (Clerk), the real backend API, posting comments, the replay page, generating statistics, saving strategies, a watchlist page, and a mobile header design.
