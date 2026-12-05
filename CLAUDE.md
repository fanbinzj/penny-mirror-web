@../penny_mirror_architecture/repo-collaboration.md
@AGENTS.md

# 本仓库：web（妖镜网站）

- 在协作约定里是 web：只做页面，数据只从 backend 的 API 取，不直连数据库。
- API 以 backend 仓库的 `docs/api.md` 为准（读 `../penny_mirror_backend` 的 `develop`）。接口能用之前，用 `src/lib/api/mock` 的样例数据。
- 主分支 `develop`。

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
