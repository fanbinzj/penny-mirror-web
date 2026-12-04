import { Link } from "@/i18n/navigation";

/** A page with just a title, a line of text and a way home, such as the 404 page. */
export function MessagePage({ title, body, backLabel }: { title: string; body: string; backLabel: string }) {
  return (
    <main className="mx-auto flex w-full max-w-[1448px] flex-1 flex-col items-start gap-3 px-6 py-16">
      <h1 className="text-[28px] font-black">{title}</h1>
      <p className="text-muted-foreground">{body}</p>
      <Link href="/" className="mt-2 text-[13px] font-medium text-primary-text">
        {backLabel}
      </Link>
    </main>
  );
}
