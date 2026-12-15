"use client";

// The month as a till receipt: one printed line per category, the total, and a barcode made
// of the days.

import Link from "next/link";
import { useMemo } from "react";
import { Receipt, ReceiptHead, ReceiptLine, ReceiptRule, ReceiptTotal, receiptLineClass } from "@/components/Receipt";
import type { Dashboard, DayTotal } from "@/lib/api";
import { categoryLabel } from "@/lib/commonMessages";
import { formatDate, formatLongMonth, formatMoney, fromMinor } from "@/lib/format";
import { useT } from "@/lib/i18n";
import { messages } from "./messages";

/** Printed amounts leave the currency sign to the total line, like a till does. */
const printed = (amount: string, currency: string) => formatMoney(amount, currency).replace(/[^\d.,-]/g, "");

export function MonthReceipt({ d, days }: { d: Dashboard; days: number }) {
  const t = useT(messages);
  const rows = useMemo(() => [...d.by_category].sort((a, b) => b.total_minor - a.total_minor), [d.by_category]);
  const month = d.month.slice(0, 7);
  const average = fromMinor(Math.floor(d.total_minor / Math.max(1, days)));
  return (
    <Receipt label={t("receiptLabel", { month: formatLongMonth(d.month) })} printKey={month}>
      <ReceiptHead title="KASA" note={t("receiptPeriod", { month: formatLongMonth(d.month), days })} />
      <ReceiptRule />
      {rows.length === 0 ? (
        <p className="py-3 text-center text-[var(--paper-faint)]">{t("receiptEmpty")}</p>
      ) : (
        <ul>
          {rows.map((r) => (
            <li key={r.category}>
              <Link
                href={`/expenses?month=${month}&category=${encodeURIComponent(r.category)}`}
                className={`${receiptLineClass} -mx-1.5 rounded px-1.5 hover:bg-[var(--paper-ink)]/[0.07]`}
              >
                <ReceiptLine name={categoryLabel(r.category)} value={printed(r.total, d.currency)} />
              </Link>
            </li>
          ))}
        </ul>
      )}
      <ReceiptRule />
      <ReceiptTotal label={t("receiptTotal")} value={formatMoney(d.total, d.currency)} />
      <p className="flex items-baseline justify-between text-[var(--paper-faint)]">
        <span>{t("dailyAverage")}</span>
        <span className="tabular-nums">{printed(average, d.currency)}</span>
      </p>
      {d.total_minor > 0 && <DayBarcode daily={d.daily.slice(0, days)} currency={d.currency} />}
    </Receipt>
  );
}

/** One bar per day so far; the wider the bar, the more that day cost. */
function DayBarcode({ daily, currency }: { daily: DayTotal[]; currency: string }) {
  const t = useT(messages);
  const max = Math.max(1, ...daily.map((x) => x.total_minor));
  const gap = 2;
  // Widths for drawing only: 1 to 8 units, on a root scale so rent day does not flatten the rest.
  const widths = daily.map((x) => 1 + Math.sqrt(x.total_minor / max) * 7);
  const starts = widths.reduce<number[]>((acc, _, i) => [...acc, i === 0 ? 0 : acc[i - 1] + widths[i - 1] + gap], []);
  const total = (starts.at(-1) ?? 0) + (widths.at(-1) ?? 1);
  return (
    <figure className="mt-5">
      <svg viewBox={`0 0 ${total} 40`} preserveAspectRatio="none" className="h-12 w-full" role="img" aria-label={t("barcodeLabel")}>
        {daily.map((x, i) => (
          <rect key={x.day} x={starts[i]} y="0" width={widths[i]} height="40" fill="var(--paper-ink)">
            <title>{`${formatDate(x.day)}: ${formatMoney(x.total, currency)}`}</title>
          </rect>
        ))}
      </svg>
      <figcaption className="mt-1.5 text-center text-xs leading-5 text-[var(--paper-faint)]">{t("barcodeNote")}</figcaption>
    </figure>
  );
}
