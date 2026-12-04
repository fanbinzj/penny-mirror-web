import { Link } from "@/i18n/navigation";

/** A simple page for routes whose design is not done yet, so links from the home page land somewhere. */
export function PlaceholderPage({ title, body, backLabel }: { title: string; body: string; backLabel: string }) {
  return (
    <main className="mx-auto flex w-full max-w-[1368px] flex-1 flex-col items-start gap-3 px-6 py-16">
      <h1 className="text-[28px] font-black">{title}</h1>
      <p className="text-muted-foreground">{body}</p>
      <Link href="/" className="mt-2 text-[13px] font-medium text-primary-text">
        {backLabel}
      </Link>
    </main>
  );
}
