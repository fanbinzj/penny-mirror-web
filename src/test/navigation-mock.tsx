import type { AnchorHTMLAttributes, ReactNode } from "react";

type Href = string | { pathname: string; hash?: string; query?: Record<string, string> };

/** Stand-in for @/i18n/navigation in unit tests, which run without the Next.js router. */
export function Link({ href, children, ...rest }: { href: Href; children?: ReactNode } & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href">) {
  const url = typeof href === "string" ? href : `${href.pathname}${href.hash ? `#${href.hash}` : ""}`;
  return (
    <a href={url} {...rest}>
      {children}
    </a>
  );
}
