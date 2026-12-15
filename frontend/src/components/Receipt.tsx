"use client";

// Kasa's one signature object: a till receipt coming out of a slot. Used for the month's
// total, for what was read from a photo, and as the sample on the sign-in page. Everything
// printed on it is data; nothing else in the app uses the paper, the mono face or the torn edge.

import type { ReactNode } from "react";

/** The slot and the paper. Change `printKey` to print a new receipt. */
export function Receipt({
  label,
  printKey,
  children,
  className = "",
}: {
  label: string;
  printKey?: string | number;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section aria-label={label} className={`mx-auto w-full max-w-sm ${className}`}>
      <div aria-hidden className="relative z-10 h-2.5 rounded-full bg-[var(--slot)]" />
      <div className="receipt-feed -mt-1">
        <div key={printKey} className="receipt-print receipt-shadow px-3">
          <div className="receipt px-5 pt-7 pb-9 font-mono text-[13px] leading-6">{children}</div>
        </div>
      </div>
    </section>
  );
}

/** Dashed line between parts of the receipt. */
export function ReceiptRule() {
  return <hr aria-hidden className="my-3 border-0 border-t border-dashed border-[var(--paper-ink)]/40" />;
}

/** "Market ........ 1.544,99" */
export function ReceiptLine({ name, value }: { name: ReactNode; value: ReactNode }) {
  return (
    <>
      <span className="min-w-0">{name}</span>
      <span aria-hidden className="leader" />
      <span className="whitespace-nowrap tabular-nums">{value}</span>
    </>
  );
}

export const receiptLineClass = "flex items-baseline gap-1.5";

/** Name at the top, with a quieter second line. */
export function ReceiptHead({ title, note }: { title: string; note?: ReactNode }) {
  return (
    <>
      <p className="text-center text-base font-semibold">{title}</p>
      {note && <p className="text-center text-[var(--paper-faint)]">{note}</p>}
    </>
  );
}

export function ReceiptTotal({ label, value }: { label: string; value: ReactNode }) {
  return (
    <p className="flex items-baseline justify-between gap-3 text-lg leading-8 font-semibold">
      <span>{label}</span>
      <span className="tabular-nums">{value}</span>
    </p>
  );
}
