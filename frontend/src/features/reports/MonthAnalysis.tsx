"use client";

// The standing charts of one month: six-month trend, day calendar, change per category and
// the places that cost the most. Same numbers as the summary page, read in more depth.

import { type ReactNode, useState } from "react";
import { CategoryChange, RankBars, SpendCalendar, TrendBars } from "@/components/charts";
import { MonthPicker } from "@/components/pickers";
import { Async, Skeleton } from "@/components/ui";
import { api } from "@/lib/api";
import { formatLongMonth, todayIso } from "@/lib/format";
import { useApi, useDataVersion, useHydrated } from "@/lib/hooks";
import { useT } from "@/lib/i18n";
import { reportMessages } from "./messages";

export function MonthAnalysis() {
  const t = useT(reportMessages);
  const hydrated = useHydrated();
  const [month, setMonth] = useState(""); // "" = this month
  const changed = useDataVersion("expenses");
  const dash = useApi(() => api.dashboard.get(month ? `${month}-01` : undefined), [month, changed]);
  const thisMonth = hydrated ? todayIso().slice(0, 7) : undefined;
  const shown = month || dash.data?.month.slice(0, 7) || thisMonth || "";
  const pick = (m: string) => setMonth(m === thisMonth ? "" : m);

  return (
    <section aria-labelledby="month-analysis" className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="month-analysis" className="text-lg font-medium">
          {shown ? t("analysisOf", { month: formatLongMonth(shown) }) : t("analysis")}
        </h2>
        {shown && <MonthPicker compact value={shown} max={thisMonth} align="right" onChange={pick} />}
      </div>
      <Async {...dash} label={t("loading")} fallback={<Skeleton className="h-[34rem] rounded-xl" />}>
        {(d) => (
          <div className="grid overflow-hidden rounded-xl border border-border max-lg:divide-y max-lg:divide-border lg:grid-cols-[3fr_2fr]">
            <Cell title={t("lastSixMonths")} note={t("clickMonth")} className="lg:border-r lg:border-b">
              <TrendBars points={d.trend} currency={d.currency} selected={d.month.slice(0, 7)} onPick={pick} />
            </Cell>
            <Cell title={t("calendar")} note={t("darkerDays")} className="lg:border-b">
              <SpendCalendar daily={d.daily} currency={d.currency} />
            </Cell>
            <Cell title={t("compared")} note={t("comparedDescription")} className="lg:border-r">
              <CategoryChange current={d.by_category} previous={d.previous_by_category} currency={d.currency} />
            </Cell>
            <Cell title={t("topPlaces")}>
              {d.top_merchants.length === 0 ? (
                <p className="text-sm text-muted">{t("noSpendingIn", { month: formatLongMonth(d.month) })}</p>
              ) : (
                <RankBars
                  rows={d.top_merchants.map((m) => ({ name: m.merchant, total: m.total, total_minor: m.total_minor }))}
                  currency={d.currency}
                  label={t("topPlaces")}
                  detail={(i) => t("visits", { n: d.top_merchants[i].count })}
                />
              )}
            </Cell>
          </div>
        )}
      </Async>
    </section>
  );
}

function Cell({ title, note, className = "", children }: { title: string; note?: string; className?: string; children: ReactNode }) {
  return (
    <div className={`min-w-0 border-border p-4 sm:p-5 ${className}`}>
      <h3 className="text-base font-medium">{title}</h3>
      {note && <p className="text-sm text-muted">{note}</p>}
      <div className="mt-4">{children}</div>
    </div>
  );
}
