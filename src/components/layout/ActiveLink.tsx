"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

const normalize = (path: string) => path.replace(/\/+$/, "") || "/";
export function ActiveLink({
  href,
  children,
  section = false,
}: {
  href: string;
  children: ReactNode;
  section?: boolean;
}) {
  const pathname = usePathname() || "/";
  const active =
    href.startsWith("/") &&
    !href.includes("#") &&
    (normalize(pathname) === normalize(href) ||
      (section && normalize(pathname).startsWith(normalize(href) + "/")));
  return href.startsWith("/") ? (
    <Link prefetch={false} href={href} aria-current={active ? "page" : undefined}>
      {children}
    </Link>
  ) : (
    <a href={href}>{children}</a>
  );
}
