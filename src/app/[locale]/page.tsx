import { MoversSection } from "@/components/home/movers-section";
import { OnThisDaySection } from "@/components/home/on-this-day-section";
import { ReplaySection } from "@/components/home/replay-section";
import { StatsLabSection } from "@/components/home/stats-lab-section";
import { StrategySection } from "@/components/home/strategy-section";
import { VotesSection } from "@/components/home/votes-section";
import { getHomeData } from "@/lib/api/home";

export default async function HomePage() {
  const data = await getHomeData();

  return (
    <main className="mx-auto flex w-full max-w-[1368px] flex-1 flex-col gap-14 px-6 pt-7 pb-6">
      <MoversSection snapshot={data.movers} renderedAt={data.generatedAt} />
      <div className="flex flex-wrap items-start gap-10">
        <VotesSection polls={data.votes.polls} leaders={data.votes.leaders} />
        <ReplaySection replay={data.replay} />
        <OnThisDaySection data={data.onThisDay} />
      </div>
      <div className="flex flex-wrap items-start gap-10">
        <StatsLabSection stats={data.stats} />
        <StrategySection draft={data.strategy} />
      </div>
    </main>
  );
}
