import { MoversSection } from "@/components/home/movers-section";
import { OnThisDaySection } from "@/components/home/on-this-day-section";
import { ReplaySection } from "@/components/home/replay-section";
import { StatsLabSection } from "@/components/home/stats-lab-section";
import { StrategySection } from "@/components/home/strategy-section";
import { VotesSection } from "@/components/home/votes-section";
import { getHomeData } from "@/lib/api/home";
import { FEATURES } from "@/lib/features";

export default async function HomePage() {
  const data = await getHomeData();
  // Version 1 shows the movers alone; the other sections wait for their switches.
  const { polls, replay, onThisDay, statsLab, strategy } = FEATURES;

  return (
    <main className="mx-auto flex w-full max-w-[1448px] flex-1 flex-col gap-14 px-6 pt-7 pb-6">
      <MoversSection snapshot={data.movers} renderedAt={data.generatedAt} />
      {polls || replay || onThisDay ? (
        <div className="flex flex-wrap items-start gap-10">
          {polls ? <VotesSection polls={data.votes.polls} leaders={data.votes.leaders} /> : null}
          {replay ? <ReplaySection replay={data.replay} /> : null}
          {onThisDay ? <OnThisDaySection data={data.onThisDay} /> : null}
        </div>
      ) : null}
      {statsLab || strategy ? (
        <div className="flex flex-wrap items-start gap-10">
          {statsLab ? <StatsLabSection stats={data.stats} /> : null}
          {strategy ? <StrategySection draft={data.strategy} /> : null}
        </div>
      ) : null}
    </main>
  );
}
