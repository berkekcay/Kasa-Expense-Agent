"use client";

// The summary page. Left: how the month is going and the latest expenses. Right: the month's
// receipt, then money between people and what is due next. Deeper charts live in Reports.

import { ArrowRight, Inbox, Plus, ScanLine } from "lucide-react";
import Link from "next/link";
import { type ReactNode, useState } from "react";
import { BudgetMeter, PaceChart, Swatch, categoryVar } from "@/components/charts";
import { MonthPicker } from "@/components/pickers";
import { Async, Badge, Empty, Money, Skeleton, buttonClass, cardLinkClass, pageTitleClass } from "@/components/ui";
import { PinnedReports } from "@/features/reports/ReportsView";
import { api, type Dashboard } from "@/lib/api";
import { categoryLabel, common, periodLabel } from "@/lib/commonMessages";
import { formatDate, formatLongMonth, formatMoney, formatMonth, fromMinor, todayIso } from "@/lib/format";
import { useApi, useDataVersion, useHydrated } from "@/lib/hooks";
import { useT } from "@/lib/i18n";
import { MonthReceipt } from "./MonthReceipt";
import { messages } from "./messages";

export function DashboardView() {
  const hydrated = useHydrated();
  const [month, setMonth] = useState(""); // "" = this month (the API's default)
  const changed = useDataVersion("expenses"); // reload after an expense is added, edited or deleted
  const dash = useApi(() => api.dashboard.get(month ? `${month}-01` : undefined), [month, changed]);
  const thisMonth = hydrated ? todayIso().slice(0, 7) : undefined;
  const shown = month || dash.data?.month.slice(0, 7) || thisMonth || "";
  const t = useT(messages);

  return (
    <div className="flex flex-col gap-6 sm:gap-8">
      <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <h1 className={pageTitleClass}>{shown ? formatLongMonth(shown) : t("title")}</h1>
        <div className="flex flex-wrap items-center gap-2">
          {shown && (
            <MonthPicker compact value={shown} max={thisMonth} align="right" onChange={(m) => setMonth(m === thisMonth ? "" : m)} />
          )}
          <Link href="/receipts" className={buttonClass("ghost")}>
            <ScanLine aria-hidden className="size-4" /> {t("scanReceipt")}
          </Link>
          <Link href="/expenses#add" className={buttonClass("primary")}>
            <Plus aria-hidden className="size-4" /> {t("addExpense")}
          </Link>
        </div>
      </header>
      <Async {...dash} label={t("loading")} fallback={<DashboardSkeleton />}>
        {(d) => <DashboardBody d={d} isCurrent={!month} />}
      </Async>
    </div>
  );
}

// Three blocks: the month, the side column, the lists. On wide screens the side column runs
// along both; below that it comes right after the month, so the receipt stays near the total.
const COLUMNS = "grid gap-x-12 gap-y-10 xl:grid-cols-[minmax(0,1fr)_21rem] xl:grid-rows-[auto_1fr]";

function DashboardSkeleton() {
  return (
    <div aria-hidden className={COLUMNS}>
      <div className="flex flex-col gap-6">
        <Skeleton className="h-14 w-72" />
        <Skeleton className="h-72" />
        <Skeleton className="h-56" />
      </div>
      <Skeleton className="h-[30rem]" />
    </div>
  );
}

/** An open section on the sheet: a title row over a hairline, no box around it. */
function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="min-w-0">
      <div className="flex items-baseline justify-between gap-3 border-b border-border pb-2.5">
        <h2 className="text-base font-medium">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function DashboardBody({ d, isCurrent }: { d: Dashboard; isCurrent: boolean }) {
  const hydrated = useHydrated();
  const t = useT(messages);
  const tc = useT(common);
  const prevMonth = d.trend.length >= 2 ? d.trend[d.trend.length - 2].month : null;
  // Days so far: today in the current month, the whole month for past months.
  const today = hydrated ? todayIso() : null;
  const running = isCurrent && today !== null && today.slice(0, 7) === d.month.slice(0, 7);
  const days = running ? Number(today.slice(8)) : d.daily.length;
  const empty = d.total_minor === 0 && d.trend.every((p) => p.total_minor === 0);

  return (
    <div className={COLUMNS}>
      <div className="flex min-w-0 flex-col gap-5">
          {d.pending_inbox > 0 && (
            <Link
              href="/inbox"
              className="group flex items-center gap-3 rounded-lg bg-accent-soft px-3.5 py-2.5 text-sm transition-colors hover:bg-accent/15"
            >
              <Inbox aria-hidden className="size-[18px] shrink-0 text-accent" />
              <span className="flex-1">{t("inboxWaiting", { n: d.pending_inbox })}</span>
              <span className="inline-flex items-center gap-1 font-medium whitespace-nowrap text-accent">
                {t("review")}
                <ArrowRight aria-hidden className="size-4 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          )}
          {empty ? (
            <Empty
              action={
                <div className="flex flex-wrap gap-4">
                  <Link href="/expenses#add" className={cardLinkClass}>
                    {t("addAnExpense")}
                  </Link>
                  <Link href="/receipts" className={cardLinkClass}>
                    {t("scanAReceipt")}
                  </Link>
                  <Link href="/import" className={cardLinkClass}>
                    {t("importStatement")}
                  </Link>
                </div>
              }
            >
              {t("noSpending")}
            </Empty>
          ) : (
            <>
              <div>
                <p className="text-[15px] text-muted">{t("spentSoFar")}</p>
                <HeroAmount amount={d.total} currency={d.currency} />
                <PaceSentence d={d} days={days} running={running} />
              </div>
              <PaceChart
                daily={d.daily}
                previous={d.previous_daily}
                uptoDay={days}
                monthLabel={formatMonth(d.month)}
                previousLabel={prevMonth ? formatMonth(prevMonth) : t("lastMonth")}
                currency={d.currency}
              />
            </>
          )}
      </div>

      <aside className="grid min-w-0 gap-10 sm:grid-cols-2 xl:row-span-2 xl:flex xl:flex-col xl:gap-8">
        <MonthReceipt d={d} days={days} />
        <div className="flex min-w-0 flex-col gap-8">
          <HouseSection d={d} label={tc("open")} />
          <UpcomingSection d={d} />
        </div>
      </aside>

      <div className="flex min-w-0 flex-col gap-10">
        <PinnedReports />

        <Section
          title={t("budgets")}
          action={
            <Link href="/budgets" className={cardLinkClass}>
              {d.budgets.length === 0 ? t("setBudget") : t("manage")}
            </Link>
          }
        >
          {d.budgets.length === 0 ? (
            <p className="pt-4 text-sm text-muted">{t("noBudgets")}</p>
          ) : (
            <div className="grid gap-x-8 gap-y-6 pt-4 sm:grid-cols-2 2xl:grid-cols-3">
              {d.budgets.map((b) => (
                <BudgetMeter key={b.budget.id} status={b} />
              ))}
            </div>
          )}
        </Section>

        <Section
          title={t("recent")}
          action={
            <Link href="/expenses" className={cardLinkClass}>
              {t("all")}
            </Link>
          }
        >
          {d.recent_expenses.length === 0 ? (
            <p className="pt-4 text-sm text-muted">{t("noExpenses")}</p>
          ) : (
            <RecentTable rows={d.recent_expenses} />
          )}
        </Section>
      </div>
    </div>
  );
}

/** The month's total, with the kuruş set back so the lira reads first. */
function HeroAmount({ amount, currency }: { amount: string; currency: string }) {
  const text = formatMoney(amount, currency);
  const cut = text.lastIndexOf(",");
  return (
    <p className="mt-1 text-5xl leading-none font-medium tracking-[-0.03em] tabular-nums sm:text-6xl">
      {cut > 0 ? (
        <>
          {text.slice(0, cut)}
          <span className="text-muted">{text.slice(cut)}</span>
        </>
      ) : (
        text
      )}
    </p>
  );
}

/** Compares like with like: the same number of days of the month before, not all of it. */
function PaceSentence({ d, days, running }: { d: Dashboard; days: number; running: boolean }) {
  const t = useT(messages);
  const before = running
    ? d.previous_daily.slice(0, days).reduce((s, x) => s + x.total_minor, 0)
    : d.previous_month_total_minor;
  const diff = d.total_minor - before;
  if (before === 0) return <p className="mt-3 text-[15px] text-muted">{t("nothingSpentLastMonth")}</p>;
  const amount = formatMoney(fromMinor(Math.abs(diff)), d.currency);
  const key = diff === 0 ? "paceSame" : diff > 0 ? "paceMore" : "paceLess";
  return (
    <p className="mt-3 text-[15px] text-muted">
      {running ? t("paceFirstDays", { n: days }) : t("paceWholeMonth")}{" "}
      <span className={diff > 0 ? "font-medium text-danger" : diff < 0 ? "font-medium text-positive" : "text-foreground"}>
        {t(key, { amount })}
      </span>
    </p>
  );
}

function RecentTable({ rows }: { rows: Dashboard["recent_expenses"] }) {
  const t = useT(messages);
  const tc = useT(common);
  return (
    <table className="w-full text-[15px]">
      <thead className="sr-only">
        <tr>
          <th scope="col">{tc("merchant")}</th>
          <th scope="col">{tc("category")}</th>
          <th scope="col">{tc("date")}</th>
          <th scope="col">{tc("amount")}</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-border">
        {rows.map((e) => (
          <tr key={e.id}>
            <td className="max-w-0 py-2.5 pr-3 sm:w-1/2">
              <span className="flex min-w-0 items-center gap-2">
                <span className="truncate">{e.merchant}</span>
                {e.house_id !== null && <Badge>{tc("house")}</Badge>}
              </span>
              <span className="text-[13px] text-muted sm:hidden">{formatDate(e.expense_date)}</span>
            </td>
            <td className="py-2.5 pr-3 text-sm text-muted max-sm:hidden">
              <span className="inline-flex items-center gap-2">
                <Swatch color={categoryVar(e.category ?? "")} />
                {e.category ? categoryLabel(e.category) : ""}
              </span>
            </td>
            <td className="py-2.5 pr-3 text-sm whitespace-nowrap text-muted tabular-nums max-sm:hidden">
              {formatDate(e.expense_date)}
            </td>
            <td className="py-2.5 text-right tabular-nums">
              <Money amount={e.my_amount} currency={e.currency} />
              {e.house_id !== null && e.my_amount_minor !== e.total_minor && (
                <span className="block text-[13px] text-muted">
                  {t("ofTotal")} <Money amount={e.total} currency={e.currency} />
                </span>
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function HouseSection({ d, label }: { d: Dashboard; label: string }) {
  const t = useT(messages);
  return (
    <Section
      title={t("houseBalances")}
      action={
        <Link href="/houses" className={cardLinkClass}>
          {label}
        </Link>
      }
    >
      {d.house_balances.length === 0 ? (
        <p className="pt-4 text-sm text-muted">{t("notInHouse")}</p>
      ) : (
        <ul className="divide-y divide-border">
          {d.house_balances.map((h) => (
            <li key={h.house_id} className="flex items-baseline justify-between gap-3 py-3 text-[15px]">
              <span className="min-w-0 truncate">{h.house_name}</span>
              {h.balance_minor === 0 ? (
                <span className="text-sm text-muted">{t("allSettled")}</span>
              ) : (
                <span className="text-right">
                  <Money
                    amount={h.balance.replace(/^-/, "")}
                    currency={h.currency}
                    className={`font-medium tabular-nums ${h.balance_minor > 0 ? "text-positive" : "text-danger"}`}
                  />
                  <span className="block text-[13px] text-muted">{t(h.balance_minor > 0 ? "youAreOwed" : "youOwe")}</span>
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}

function UpcomingSection({ d }: { d: Dashboard }) {
  const t = useT(messages);
  return (
    <Section
      title={t("upcoming")}
      action={
        <Link href="/subscriptions" className={cardLinkClass}>
          {t("all")}
        </Link>
      }
    >
      {d.upcoming_subscriptions.length === 0 ? (
        <p className="pt-4 text-sm text-muted">{t("noUpcoming")}</p>
      ) : (
        <ul className="divide-y divide-border">
          {d.upcoming_subscriptions.map((s) => (
            <li key={s.id} className="flex items-baseline justify-between gap-3 py-3 text-[15px]">
              <span className="min-w-0">
                <span className="block truncate">{s.display_name}</span>
                <span className="text-[13px] text-muted">
                  {formatDate(s.next_expected_date)}, {periodLabel(s.period)}
                </span>
              </span>
              <Money amount={s.amount} currency={s.currency} className="tabular-nums" />
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}
