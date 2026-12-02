"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Check, Copy, LoaderCircle } from "lucide-react";
import type { T } from "./labels";

/** What the homepage card and the developer's page share. */

export const Alert = ({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) => (
  <p role="alert" className={`text-sm text-critical ${className}`}>
    {children}
  </p>
);

/** A text button for the quiet actions (resend, sign out, report). */
export const linkButton =
  "w-fit text-sm text-muted underline underline-offset-4 hover:text-ink disabled:no-underline disabled:opacity-60";

export const Spinner = () => (
  <LoaderCircle
    className="size-4 animate-spin motion-reduce:animate-none"
    aria-hidden
  />
);

function CopyRow({ label, value, t }: { label: string; value: string; t: T }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      return;
    }
    setCopied(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="grid grid-cols-[4.5rem_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 rounded-lg border border-line bg-surface-0 py-2 pr-2 pl-3 max-sm:grid-cols-[minmax(0,1fr)_auto]">
      <dt className="text-xs text-muted max-sm:col-span-2">{label}</dt>
      <dd className="min-w-0 py-1 font-mono text-xs leading-5 [overflow-wrap:anywhere] text-ink select-all">
        {value}
      </dd>
      <button
        type="button"
        className="btn-ghost btn-sm shrink-0"
        aria-label={t(copied ? "verifyCopied" : "verifyCopyField", {
          field: label,
        })}
        onClick={copy}
      >
        {copied ? (
          <Check className="size-3.5" aria-hidden />
        ) : (
          <Copy className="size-3.5" aria-hidden />
        )}
        {t(copied ? "verifyCopied" : "verifyCopy")}
      </button>
    </div>
  );
}

/** A DNS record as three rows, each with its own Copy button. */
export function RecordFields({
  record,
  t,
}: {
  record: { type: string; host: string; value: string };
  t: T;
}) {
  return (
    <dl className="grid gap-2">
      <CopyRow label={t("verifyDnsType")} value={record.type} t={t} />
      <CopyRow label={t("verifyDnsHost")} value={record.host} t={t} />
      <CopyRow label={t("verifyDnsValue")} value={record.value} t={t} />
    </dl>
  );
}
