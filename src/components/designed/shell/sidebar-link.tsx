"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { PanelLeft } from "lucide-react";
import { usePathname } from "next/navigation";

/*
 * The sidebar's parts that need the browser. Closed, the sidebar is a rail of icons
 * (`data-sidebar="closed"` on <html>; the rules are at the end of globals.css): `data-rail-hide`
 * goes, `data-rail-only` comes, `data-side-item` centres its icon.
 */

const strip = (p: string) => p.replace(/\/$/, "");

const setRail = (closed: boolean) => {
  document.documentElement.dataset.sidebar = closed ? "closed" : "";
};

/** The homepage, in either language, and `/test-my-catalogue`, which renders the same page. */
const HOME = /^\/[a-z]{2}(\/test-my-catalogue)?$/;

/** One thing on the homepage, another everywhere else: its own sidebar (owner's sketch, 3 Dec 2026), and no footer (4 Dec). */
export function HomeSwitch({
  home,
  site,
}: {
  home: ReactNode;
  site: ReactNode;
}) {
  return HOME.test(strip(usePathname() ?? "")) ? home : site;
}

/**
 * Close the sidebar to its rail, or open it again, as the prototype's panel button does.
 * ponytail: not remembered across a reload; keep it in localStorage if people ask.
 */
export function SidebarToggle({
  close,
  open,
}: {
  close: string;
  open: string;
}) {
  return (
    <button
      type="button"
      onClick={() =>
        setRail(document.documentElement.dataset.sidebar !== "closed")
      }
      className="grid size-8 place-items-center rounded-lg text-muted hover:bg-surface-1 hover:text-ink focus-visible:outline-2 focus-visible:outline-focus"
    >
      <PanelLeft className="size-4.5" aria-hidden />
      <span data-rail-hide className="sr-only">
        {close}
      </span>
      <span data-rail-only className="sr-only">
        {open}
      </span>
    </button>
  );
}

/** Marks the header `data-scrolled` once the page moves, so it takes a background (globals.css). */
export function HeaderScrolled() {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const header = ref.current?.closest("header");
    if (!header) return;
    const on = () =>
      header.toggleAttribute("data-scrolled", window.scrollY > 0);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return <span ref={ref} hidden />;
}
