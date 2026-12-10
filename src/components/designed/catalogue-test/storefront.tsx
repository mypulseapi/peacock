"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import styles from "./storefront.module.css";

/**
 * Test My Catalogue's start screen draws a miniature online store that Pulse reads, in place of a heading
 * (REQ-STORE-URL-AUDIT, owner 10 Dec 2026): the catalogue is outlined, a beam scans it, two products keep a highlight and a
 * tag, and it all returns to the still store. It is one six-second loop in pure CSS (`storefront.module.css`), illustrative
 * only: no score, figure or result. The script only pauses it: the visitor's button, and the browser when the illustration
 * is off screen or the tab is hidden, without a re-render.
 *
 * Vendored from rainbow's penguin, `apps/web/penguin/src/components/catalogue-test/storefront.tsx`: the same illustration
 * on the portal's Test My Catalogue. A copy, not a fork; change both together (SITES.md § What is duplicated today).
 */

/** Each card reacts this many seconds after the one on its left, as the beam crosses the row. */
const CARD_STEP_S = 0.06;
/** Where the cards' row starts and the step between cards, in the drawing's 280 by 210 units. */
const ROW = { x: 16, y: 86, step: 63 };

/** The products, left to right: whether the analysis keeps it highlighted, and its silhouette. */
const PRODUCTS: { name: string; selected: boolean; shape: ReactNode }[] = [
  {
    name: "tee",
    selected: false,
    shape: (
      <path d="M-7 -13 L-15 -9.5 L-18 -1.5 L-12 1.5 L-10.5 -1.5 L-10.5 13 L10.5 13 L10.5 -1.5 L12 1.5 L18 -1.5 L15 -9.5 L7 -13 Q0 -8 -7 -13 Z" />
    ),
  },
  {
    name: "sneaker",
    selected: true,
    shape: (
      <>
        <path d="M-18 5 L-18 -7 Q-18 -10 -15 -10 L-9 -10 Q-7 -10 -5.5 -7.5 L-3 -4.5 Q-1 -3 2 -2.5 L11 -0.5 Q18 1 18 5 Z" />
        <path d="M-19 5 L19 5 Q19 10.5 15 10.5 L-15 10.5 Q-19 10.5 -19 5 Z" />
        <path
          className={styles.open}
          d="M-6.5 -6.5 L-3.8 -4 M-3 -6 L-0.2 -3.3"
        />
      </>
    ),
  },
  {
    name: "handbag",
    selected: false,
    shape: (
      <>
        <path className={styles.open} d="M-7 -5 Q-7 -15 0 -15 Q7 -15 7 -5" />
        <path d="M-14 -5 L14 -5 L17 14 L-17 14 Z" />
        <path className={styles.open} d="M-14.5 1 Q0 9 14.5 1" />
        <circle cx="0" cy="5" r="1.5" />
      </>
    ),
  },
  {
    name: "headphones",
    selected: true,
    shape: (
      <>
        <path className={styles.open} d="M-14 6 Q-14 -15 0 -15 Q14 -15 14 6" />
        <rect x="-18" y="0" width="8" height="15" rx="4" />
        <rect x="10" y="0" width="8" height="15" rx="4" />
      </>
    ),
  },
];

const placed = PRODUCTS.map((p, i) => ({
  ...p,
  x: ROW.x + i * ROW.step,
  offset: { "--off": `${(i * CARD_STEP_S).toFixed(2)}s` } as CSSProperties,
}));

const a = (...names: string[]) => [styles.a, ...names].join(" ");

// Shapes that never move are one path each: fewer nodes for the browser to style every frame.
/** The window's three dots, the address bar's dot and the logo's dot. */
const DOTS =
  "M11.5 14a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0 M19.5 14a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0 M27.5 14a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0 M50 14a2 2 0 1 0 4 0a2 2 0 1 0 -4 0 M19.8 37a2.2 2.2 0 1 0 4.4 0a2.2 2.2 0 1 0 -4.4 0";
/** The skeleton lines: the address, the nav links, the collection's subtitle and the sort chip's value. */
const SKELETON =
  "M59.5 14H102.5 M39.5 37H58.5 M67.5 37H82.5 M91.5 37H114.5 M123.5 37H140.5 M17.5 69.5H48.5 M222.5 63.5H241.5";
/** Search, then the cart with its wheels. */
const SEARCH = "M227 36a4 4 0 1 0 -8 0a4 4 0 1 0 8 0 M226 39 L229 42";
const CART =
  "M238 32 H241 L243.2 40.5 H252 L254 34.5 H241.6 M243.5 43.6a1 1 0 1 0 2 0a1 1 0 1 0 -2 0 M249.5 43.6a1 1 0 1 0 2 0a1 1 0 1 0 -2 0";
/** A card's three colour dots, one animated path. */
const SWATCHES =
  "M5.8 89a2.2 2.2 0 1 0 4.4 0a2.2 2.2 0 1 0 -4.4 0 M13.3 89a2.2 2.2 0 1 0 4.4 0a2.2 2.2 0 1 0 -4.4 0 M20.8 89a2.2 2.2 0 1 0 4.4 0a2.2 2.2 0 1 0 -4.4 0";

export function Storefront({
  pauseLabel,
  playLabel,
}: {
  pauseLabel: string;
  playLabel: string;
}) {
  const root = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  // Two on one page keep their own clip and gradient.
  const uid = `cs${useId().replace(/[^\w-]/g, "")}`;

  // The browser pauses it off screen and in a hidden tab: attributes on the element, so React does not render again.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const onVisibility = () =>
      el.toggleAttribute("data-hidden", document.hidden);
    const observer = new IntersectionObserver((entries) =>
      el.toggleAttribute(
        "data-offscreen",
        !entries.some((e) => e.isIntersecting),
      ),
    );
    observer.observe(el);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  const label = paused ? playLabel : pauseLabel;

  return (
    <div ref={root} className={styles.root} data-paused={paused || undefined}>
      <svg
        className={styles.svg}
        viewBox="0 0 280 210"
        aria-hidden
        focusable="false"
      >
        <defs>
          <clipPath id={`${uid}-clip`}>
            <rect x="8" y="78" width="260" height="116" rx="8" />
          </clipPath>
          <linearGradient id={`${uid}-trail`} x1="0" y1="0" x2="0" y2="1">
            <stop className={styles.stop} offset="0" stopOpacity="0" />
            <stop className={styles.stop} offset="1" stopOpacity="0.18" />
          </linearGradient>
        </defs>

        <g data-part="browser-frame">
          <rect
            className={styles.shadow}
            x="5"
            y="6"
            width="272"
            height="200"
            rx="12"
          />
          <rect
            className={styles.window}
            x="2"
            y="2"
            width="272"
            height="200"
            rx="12"
          />
          <rect
            className={styles.addr}
            x="42"
            y="8"
            width="150"
            height="12"
            rx="6"
          />
          <path className={styles.skel} d={DOTS} />
          <path className={styles.skelLine} d={SKELETON} />
          <path className={styles.rule} d="M2 26 H274" />
        </g>

        <g data-part="storefront-navigation">
          <rect
            className={styles.outline}
            x="16"
            y="31"
            width="12"
            height="12"
            rx="3.5"
          />
          <path className={styles.icon} d={SEARCH} />
          <path className={styles.icon} d={CART} />
          <path className={styles.rule} d="M2 48 H274" />
        </g>

        <g data-part="catalogue-header">
          <rect
            className={`${styles.skel} ${styles.skelStrong}`}
            x="16"
            y="57"
            width="56"
            height="6"
            rx="3"
          />
          <rect
            className={styles.outline}
            x="170"
            y="57"
            width="38"
            height="13"
            rx="6.5"
          />
          <path
            className={styles.icon}
            d="M178 61.5 H194 M180.5 63.5 H191.5 M183 65.5 H189"
          />
          <rect
            className={styles.outline}
            x="214"
            y="57"
            width="46"
            height="13"
            rx="6.5"
          />
          <path className={styles.icon} d="M248 61.5 L250.5 64 L253 61.5" />
        </g>

        <g data-part="detection-boundary">
          <rect
            className={a(styles.boundary)}
            x="8"
            y="78"
            width="260"
            height="116"
            rx="8"
          />
        </g>

        <g data-part="product-grid">
          {placed.map((p) => (
            <g
              key={p.name}
              className={p.selected ? styles.selected : undefined}
              transform={`translate(${p.x} ${ROW.y})`}
              style={p.offset}
            >
              <rect className={a(styles.card)} width="55" height="100" rx="7" />
              {/* An image tile changes colour only on a product the analysis keeps. */}
              <rect
                className={p.selected ? a(styles.img) : styles.img}
                x="4"
                y="4"
                width="47"
                height="56"
                rx="4"
              />
              <g className={styles.sil} transform="translate(27.5 32)">
                {p.shape}
              </g>
              <rect
                className={a(styles.meta)}
                x="6"
                y="68"
                width="36"
                height="3.5"
                rx="1.75"
              />
              <rect
                className={a(styles.meta, styles.line2)}
                x="6"
                y="76"
                width="24"
                height="3.5"
                rx="1.75"
              />
              <path className={a(styles.meta, styles.dots)} d={SWATCHES} />
            </g>
          ))}
        </g>

        <g data-part="scanner-overlay" clipPath={`url(#${uid}-clip)`}>
          <g className={a(styles.beam)}>
            <rect
              x="8"
              y="-28"
              width="260"
              height="28"
              fill={`url(#${uid}-trail)`}
            />
            <rect
              className={styles.beamLine}
              x="8"
              y="-0.75"
              width="260"
              height="1.5"
            />
          </g>
        </g>

        <g data-part="analysis-indicators">
          {placed
            .filter((p) => p.selected)
            .map((p) => (
              // The place is the attribute, the reveal a CSS transform on the group inside: one would replace the other.
              <g
                key={p.name}
                transform={`translate(${p.x + 50} ${ROW.y + 6})`}
                style={p.offset}
              >
                <g className={a(styles.badge)}>
                  <circle className={styles.badgeRing} r="5.5" />
                  <path
                    className={styles.tag}
                    d="M-2.4 0.6 L0.4 -2.2 L2.6 -2.2 L2.6 0 L-0.2 2.8 Z"
                  />
                  <circle
                    className={styles.tagDot}
                    cx="1.3"
                    cy="-0.9"
                    r="0.6"
                  />
                </g>
              </g>
            ))}
        </g>
      </svg>

      <button
        type="button"
        className={styles.toggle}
        aria-pressed={paused}
        aria-label={label}
        title={label}
        onClick={() => setPaused((was) => !was)}
      >
        <span className={styles.toggleFace}>
          <svg
            width="12"
            height="12"
            viewBox="0 0 12 12"
            fill="currentColor"
            aria-hidden
          >
            {paused ? (
              <path
                d="M3.5 2.2 L9.6 6 L3.5 9.8 Z"
                stroke="currentColor"
                strokeLinejoin="round"
              />
            ) : (
              <>
                <rect x="2.5" y="2" width="2.4" height="8" rx="0.8" />
                <rect x="7.1" y="2" width="2.4" height="8" rx="0.8" />
              </>
            )}
          </svg>
        </span>
      </button>
    </div>
  );
}
