"use client";

import { useRef, useState } from "react";

const LENGTH = 6;

/**
 * Six boxes that take a typed or pasted code and report it on the sixth digit. The parent remounts
 * them (a new `key`) to clear a wrong code. `label(n)` names box `n` for a screen reader.
 */
export function CodeBoxes({
  group,
  label,
  busy,
  invalid,
  onDone,
}: {
  group: string;
  label: (n: number) => string;
  busy: boolean;
  invalid: boolean;
  onDone: (code: string) => void;
}) {
  const [value, setValue] = useState("");
  const boxes = useRef<(HTMLInputElement | null)[]>([]);

  const put = (next: string) => {
    const digits = next.replace(/\D/g, "").slice(0, LENGTH);
    setValue(digits);
    boxes.current[Math.min(digits.length, LENGTH - 1)]?.focus();
    if (digits.length === LENGTH) onDone(digits);
  };

  return (
    <div
      role="group"
      aria-label={group}
      className="grid w-full max-w-72 grid-cols-6 gap-2"
    >
      {Array.from({ length: LENGTH }, (_, i) => (
        <input
          key={i}
          ref={(el) => {
            boxes.current[i] = el;
          }}
          className="h-11 w-full min-w-0 rounded-control border border-line-control bg-card text-center font-mono text-lg text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:opacity-60"
          value={value[i] ?? ""}
          disabled={busy}
          aria-label={label(i + 1)}
          aria-invalid={invalid}
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          autoFocus={i === 0}
          maxLength={LENGTH}
          onFocus={(e) => e.target.select()}
          onChange={(e) =>
            put(value.slice(0, i) + e.target.value + value.slice(i + 1))
          }
          onKeyDown={(e) => {
            if (e.key === "Backspace" && !value[i] && i > 0)
              put(value.slice(0, i - 1));
          }}
        />
      ))}
    </div>
  );
}
