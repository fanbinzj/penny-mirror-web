# penny-mirror-web

The 妖镜 (Penny Mirror) website: US small-cap movers and stock pages for Chinese-speaking retail investors. Version 1 is the movers board alone; the up-or-down polls, replay, stats tools and discussion are built but switched off (see [Version 1](#version-1)). The data comes from the website API in [`penny_mirror_backend`](https://github.com/fanbinzj/penny_mirror_backend), specified in its [`docs/api.md`](https://github.com/fanbinzj/penny_mirror_backend/blob/develop/docs/api.md); without it, the site runs on sample data (see [Data source](#data-source)). On the Mac Studio the site runs all the time against that API (see [Keep it running on the Studio](#keep-it-running-on-the-studio)).

Stack: Next.js 16 (App Router, Cache Components) · React 19 · TypeScript · Tailwind CSS 4 · shadcn/ui (Base UI) · TanStack Table / Query · TradingView Lightweight Charts · next-intl · Vitest + Testing Library · Playwright.

## Run locally

Requires Node.js 22.22+, 24.15+ or 26+ (the test tooling needs these; the app itself runs on 20.9+).

```sh
npm install
npm run dev          # http://localhost:3000 (Chinese), http://localhost:3000/en (English)
```

In development, `?phase=pre|regular|post|closed` previews the movers boards (home page and movers page) in any market phase.

## Data source

The site reads the website API when `PENNY_API_URL` holds its origin, and runs on the sample data in `src/lib/api/mock` when it is unset:

```sh
PENNY_API_URL=http://localhost:8080 npm run build
PENNY_API_URL=http://localhost:8080 npm start
```

Set it for the build as well as for `npm start`: the build prerenders pages (and picks the stock pages to build ahead of time) from it, and the server keeps refreshing them from it about once a minute. Only the site's server calls the API; the browser never does. Version 1 of the API has the movers boards of past trading days (the latest finished day stands in for live boards, shown as that day's final boards), stock profiles with the latest day's quote, corporate actions and charts. The sections switched off for version 1 have no API yet and show sample data when switched on. Sections with no data at all (news, earnings, dilution radar, sector movers) are left off the stock page, and numbers the API sends as `null` show as "—".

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

`-b develop` checks out the branch the site is built on; the default branch, `main`, holds only the first commit for now. In a clone that is already on `main`, run `git switch develop`. `npm start` listens on every network interface, so other devices reach it at `http://<that machine's IP>:3000` (the machine's firewall must allow it). That includes the machine's IPv6 addresses, which can be public; `npm start -- -H 0.0.0.0` keeps it to IPv4. The end-to-end tests drive the installed Google Chrome; without it, run `npx playwright install chrome` first.

## Keep it running on the Studio

On the Mac Studio, launchd keeps the site running (issue #4) as `com.quant.pennymirror.web`:

- It starts when the user logs in, and again within 10 seconds whenever it stops.
- It serves a production build of `origin/develop` that reads the website API at `http://localhost:8080`. The API runs the same way, as `com.quant.pennymirror.api` (see the backend's README).
- It listens on port 3000 on IPv4 only: devices on the local network open `http://<the Studio's IP>:3000`, while the Mac's IPv6 addresses, which can be public, do not reach it.

Install it, or redeploy after `develop` changes, with the same command:

```sh
./deploy/deploy.sh
```

It:

1. Exports `origin/develop` into a new folder under `~/Library/Application Support/penny-mirror-web/releases/` and runs `npm ci` and `npm run build` there with `PENNY_API_URL`. The API has to be running, since the build prerenders pages from it. The site keeps serving the build before meanwhile, and the service does not depend on which branch this checkout is on.
2. If another server holds port 3000 (an `npm start` run by hand, say), says so and waits for it to be stopped.
3. Installs `deploy/launchd/com.quant.pennymirror.web.plist` in `~/Library/LaunchAgents/` the first time, or when the plist changed; otherwise restarts the site on the new build.
4. Waits for the site to answer. If the new build does not answer, the site goes back to the build before.

The port and `PENNY_API_URL` are set in the plist, and the build reads them from there. The script does not run the tests: run them before merging into `develop`.

| To | Run |
| --- | --- |
| Read the log | `tail -f ~/Library/Logs/penny-mirror/web.log` |
| See its state | `launchctl print gui/$(id -u)/com.quant.pennymirror.web \| grep -E 'state =\|pid ='` |
| See the running version | `cat ~/Library/Application\ Support/penny-mirror-web/deployed.txt` |
| Restart it | `launchctl kickstart -k gui/$(id -u)/com.quant.pennymirror.web` |
| Uninstall it (the log stays) | `./deploy/uninstall.sh` |

While it runs, port 3000 is taken: `npm run dev` moves to the next free port (it prints which), and the end-to-end tests use port 3100 anyway.

## Pages

| Route | What it is |
| --- | --- |
| `/` | Home: the three movers boards (top ten each, with headlines); switched off for version 1: polls, replay, on this day, stats lab, AI strategy |
| `/movers` | The full 异动榜: every stock on a session's board, with filters (price, float, relative volume, stage), sorting, paging, CSV export and the earlier trading days that have boards. The view lives in the URL (`?session=pre&stage=continuing&sort=price.desc&page=2&date=2026-11-30`) |
| `/stock/KRVX` | A stock page: price and chart (1D–All), news and SEC filings, splits, reverse splits, new symbols and names, earnings and cash runway, key data, dilution radar, sector movers; switched off for version 1: discussion, up-or-down poll, the watchlist button. A former symbol redirects to the current one |

English lives under `/en` (`/en/movers`, `/en/stock/KRVX`). Stock pages for the day's top movers are built ahead of time; any other ticker renders on its first visit and is cached after that.

### Version 1

Version 1 (the user's decision of 2026-12-06, issue #2) shows the movers board alone: the home page's boards, `/movers` and stock pages. The other sections, the header's sign-in button and the stock page's watchlist button keep their code, sample data and tests but are switched off in `src/lib/features.ts`; turning one on there brings it back, with its link in the main navigation. The end-to-end tests follow the switches, and the unit tests switch the sections on where they test them.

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
src/lib/api/                 data access: v1.ts (the API's types, per docs/api.md), types.ts (what pages read),
                             backend.ts (PENNY_API_URL, fetch), from-api.ts (API answers → page data),
                             server readers (movers.ts, stock.ts, …), browser client, mock/
src/lib/features.ts          which sections are switched on (version 1: the movers board alone)
src/lib/market/              US market sessions, trading days, NYSE holidays, movers board layout
src/proxy.ts                 next-intl locale routing
e2e/                         Playwright tests
deploy/                      the Studio's always-on site: deploy.sh, uninstall.sh, launchd/ (the LaunchAgent)
```

## Conventions

- **Design source.** The pages implement the 妖镜 首页与个股页 v2 design canvas (Claude Design): the home page its 首页 · 上一版 board (`Main-prev.dc.html`, with the news-driven movers board), the movers page its 异动榜 board and the stock page its 个股页 board. 首页 · 新版 is not used. Where the drafts differ, the newer home board wins: the movers page also shows each stock's headline, news score and marks, and the 第二波 stage; the stock page is drawn for "XAAA" and implemented for KRVX (the same stock under its new ticker). Every page uses the home page's 1400px content width so the header lines up. The draft's three themes (深色 / 浅色 / 黑金) and both colour schemes (绿涨红跌 / 红涨绿跌) are reader settings in the footer, stored in the `yj-theme` / `yj-updown` cookies.
- **Colours.** Use the tokens in `src/app/globals.css` (`bg-card`, `text-muted-foreground`, `text-primary-text`, …). Never hard-code a rising or falling colour: use `text-up` / `text-down` (and `bg-up-soft` / `bg-down-soft`), which follow the reader's setting. Risk tags use `warn`, never up/down. The chart reads the same tokens at runtime.
- **Numbers and times.** Format through `src/lib/format.ts`: Chinese amounts and share counts use 万 / 亿, English ones K / M / B. Market times are US Eastern; the movers headers also show the reader's local time. Market data is delayed at least 15 minutes, and pages say so.
- **Data.** Pages read through `src/lib/api/*` (`'use cache'` with `cacheLife("minutes")`, so pages regenerate about once a minute), which call the API or, without `PENNY_API_URL`, `src/lib/api/mock`: `movers.ts` (the design's top ten per session, a generated rest of the board, generated earlier days, playing a live feed), `stock.ts` (KRVX from the design; any other ticker generated to agree with its rows on the boards) and `companies.ts`. `src/lib/api/v1.ts` mirrors the API's `docs/api.md` field for field; when the API changes, change it there first, then `from-api.ts` and the sample data. The API's times are ISO 8601 instants with New York's offset; the site turns them into New York clock times itself.
- **Reader choices.** Up-or-down picks (shared by the home page and stock pages) and the watchlist are kept in the browser's localStorage until sign-in exists. The comment box explains that posting needs an account instead of pretending to post.
- **Market calendar.** `src/lib/market/calendar.ts` holds NYSE holidays and early closes for 2026–2028. Extend it yearly, or replace it once the backend serves the trading calendar.

## Not built yet

Sign-in (Clerk), live (intraday) boards and the data version 1 of the API lacks (news, earnings, dilution, sector movers, stages and marks), posting comments, the replay page, generating statistics, saving strategies, a watchlist page, and a mobile header design.
