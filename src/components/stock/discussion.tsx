"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useClientMinute } from "@/hooks/use-market-clock";
import { fetchStockComments } from "@/lib/api/client";
import { COMMENT_SORTS, type CommentSort, type Stance, type StockCommentsPage } from "@/lib/api/types";
import { formatPercent } from "@/lib/format";
import { cn } from "@/lib/utils";

const STANCES: readonly Stance[] = ["bull", "bear", "neutral"];

const STANCE_TONE = { bull: "up", bear: "down", neutral: "neutral" } as const;

const STANCE_CHIP: Record<Stance, string> = {
  bull: "border-up bg-up-soft text-up",
  bear: "border-down bg-down-soft text-down",
  neutral: "border-muted-foreground bg-neutral-soft text-muted-foreground",
};

/** "[用户 A]" → "A". */
const initialOf = (author: string) => author.replace(/[[\]\s]/g, "").slice(-1).toUpperCase();

/**
 * 讨论: newest or most liked comments, a page at a time, and a composer. Posting needs an account,
 * which does not exist yet, so the composer says so instead of pretending to post.
 */
export function Discussion({
  symbol,
  initial,
  generatedAt,
  headingId,
}: {
  symbol: string;
  initial: StockCommentsPage;
  generatedAt: number;
  headingId: string;
}) {
  const t = useTranslations("Stock.discussion");
  const sections = useTranslations("Stock.sections");
  const locale = useLocale();
  const format = useFormatter();
  const clientNow = useClientMinute();
  const now = clientNow ?? new Date(generatedAt);

  const [sort, setSort] = useState<CommentSort>("latest");
  const comments = useInfiniteQuery({
    queryKey: ["stock-comments", locale, symbol, sort],
    queryFn: ({ pageParam }) => fetchStockComments(locale, symbol, sort, pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
    initialData: sort === "latest" ? { pages: [initial], pageParams: [null] } : undefined,
    initialDataUpdatedAt: sort === "latest" ? generatedAt : undefined,
    staleTime: 60_000,
    // Only in the browser: a disabled query also skips the staleness check while prerendering.
    enabled: clientNow !== null,
  });
  const list = comments.data?.pages.flatMap((page) => page.comments) ?? [];

  const [liked, setLiked] = useState<ReadonlySet<string>>(new Set());
  const [draft, setDraft] = useState("");
  const [stance, setStance] = useState<Stance>("bull");
  const [needsSignIn, setNeedsSignIn] = useState(false);
  const composer = useRef<HTMLTextAreaElement>(null);

  function toggleLike(id: string) {
    setLiked((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function reply(author: string) {
    setDraft(t("replyPrefix", { user: author }));
    composer.current?.focus();
  }

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <h2 id={headingId} className="text-xl font-bold">
          {sections("discussion")}
        </h2>
        <div role="group" aria-label={t("sortLabel")} className="ml-auto flex gap-0.5 rounded-lg bg-card p-[3px]">
          {COMMENT_SORTS.map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={sort === s}
              onClick={() => setSort(s)}
              className={cn(
                "h-8 rounded-md px-3.5 text-[13px]",
                sort === s ? "bg-background font-semibold text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {t(`sorts.${s}`)}
            </button>
          ))}
        </div>
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          setNeedsSignIn(true);
        }}
        className="flex flex-col gap-3 rounded-xl border border-border px-4 py-3.5"
      >
        <label className="flex flex-col">
          <span className="sr-only">{t("composerLabel")}</span>
          <textarea
            ref={composer}
            rows={3}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder={t("placeholder", { symbol })}
            className="resize-y bg-transparent text-[15px] leading-[1.6] outline-none placeholder:text-muted-foreground"
          />
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[13px] text-muted-foreground" id="stance-label">
            {t("myStance")}
          </span>
          <div role="group" aria-labelledby="stance-label" className="flex flex-wrap gap-2">
            {STANCES.map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={stance === s}
                onClick={() => setStance(s)}
                className={cn(
                  "h-9 rounded-full border px-3.5 text-[13px]",
                  stance === s ? cn(STANCE_CHIP[s], "font-semibold") : "border-border text-muted-foreground hover:text-foreground",
                )}
              >
                {t(`stances.${s}`)}
              </button>
            ))}
          </div>
          <Button type="submit" size="pill" className="ml-auto px-5">
            {t("post")}
          </Button>
        </div>
        <p role="status" className={cn("text-[13px] text-warn", !needsSignIn && "sr-only")}>
          {needsSignIn ? t("signInToPost") : ""}
        </p>
      </form>

      {comments.isError && list.length === 0 ? <p className="py-6 text-muted-foreground">{t("loadFailed")}</p> : null}
      {comments.isPending ? <p className="py-6 text-muted-foreground">{t("loading")}</p> : null}
      {!comments.isPending && !comments.isError && list.length === 0 ? <p className="py-6 text-muted-foreground">{t("empty")}</p> : null}

      <div>
        {list.map((comment) => {
          const isLiked = liked.has(comment.id);
          return (
            <article key={comment.id} className="flex gap-3 border-b border-border py-4">
              <span
                aria-hidden="true"
                className="flex size-9 flex-none items-center justify-center rounded-full bg-card font-semibold text-muted-foreground"
              >
                {initialOf(comment.author)}
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <div className="flex flex-wrap items-center gap-2 text-[13px]">
                  <span className="font-semibold">{comment.author}</span>
                  <Badge variant={STANCE_TONE[comment.stance]} size="tag" className="font-medium">
                    {t(`stances.${comment.stance}`)}
                  </Badge>
                  <time dateTime={comment.postedAt} className="text-muted-foreground">
                    {format.relativeTime(new Date(comment.postedAt), now)}
                  </time>
                  <span className="text-muted-foreground">{t("accuracy", { pct: formatPercent(comment.accuracyPct) })}</span>
                </div>
                <p className="text-[15px] leading-[1.65]">{comment.text}</p>
                <div className="flex gap-4 text-[13px] text-muted-foreground">
                  <button
                    type="button"
                    aria-pressed={isLiked}
                    onClick={() => toggleLike(comment.id)}
                    className={cn("py-1 hover:text-foreground", isLiked && "font-semibold text-primary-text")}
                  >
                    {t("likes", { count: comment.likes + (isLiked ? 1 : 0) })}
                  </button>
                  <button type="button" onClick={() => reply(comment.author)} className="py-1 hover:text-foreground">
                    {t("reply")}
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {comments.hasNextPage ? (
        <Button
          type="button"
          variant="outline"
          size="pill-lg"
          onClick={() => comments.fetchNextPage()}
          disabled={comments.isFetchingNextPage}
          className="mt-4 w-full"
        >
          {comments.isFetchingNextPage ? t("loading") : t("loadMore")}
        </Button>
      ) : null}
    </>
  );
}
