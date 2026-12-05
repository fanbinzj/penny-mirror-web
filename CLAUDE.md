@../penny_mirror_architecture/repo-collaboration.md
@AGENTS.md

本仓库在协作约定里是 **web**。

读不到上面引用的约定时（比如云端只 clone 了本仓库），先运行 `gh api "repos/fanbinzj/penny_mirror_architecture/contents/repo-collaboration.md?ref=main" -H "Accept: application/vnd.github.raw"` 读它。

# Frontend tech stack — Penny Mirror (妖镜)

- Framework: Next.js (App Router)
- UI library: React
- Language: TypeScript (strict)
- Styling: Tailwind CSS
- Components: shadcn/ui
- Tables: TanStack Table
- Client-side data fetching: TanStack Query
- Charts: TradingView Lightweight Charts
- i18n: next-intl (Chinese default, English secondary)
- Auth: Clerk
- Tests: Vitest + Testing Library (unit), Playwright (end-to-end)
