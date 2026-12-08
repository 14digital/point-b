import type { Metadata } from "next";
import type { ReactNode } from "react";

/** The faculty is invited: these pages work for anyone with the link the team sends, but are kept out of search and menus. */
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function BecomeMentorLayout({ children }: { children: ReactNode }) {
  return children;
}
