"use client";

import { MessageSquareText } from "lucide-react";
import Link from "next/link";
import { Async, Empty, PageHeader, Skeleton, buttonClass, cardLinkClass } from "@/components/ui";
import { api } from "@/lib/api";
import { useApi, useDataVersion } from "@/lib/hooks";
import { useT } from "@/lib/i18n";
import { MonthAnalysis } from "./MonthAnalysis";
import { ReportCard } from "./ReportCard";
import { reportMessages } from "./messages";

export function ReportsView() {
  const t = useT(reportMessages);
  const version = useDataVersion("reports");
  const list = useApi(() => api.reports.list(), [version]);
  return (
    <>
      <PageHeader
        title={t("title")}
        subtitle={t("subtitle")}
        actions={
          <Link href="/chat" className={buttonClass("primary")}>
            <MessageSquareText aria-hidden className="size-4" /> {t("askKasa")}
          </Link>
        }
      />
      <div className="flex flex-col gap-10">
        <MonthAnalysis />
        <section aria-labelledby="saved-reports" className="flex flex-col gap-5">
          <div>
            <h2 id="saved-reports" className="text-lg font-medium">
              {t("saved")}
            </h2>
            <p className="max-w-[65ch] text-sm text-muted">{t("savedHint")}</p>
          </div>
          <Async
            {...list}
            label={t("loading")}
            fallback={
              <div className="grid gap-6 lg:grid-cols-2">
                <Skeleton className="h-80 rounded-xl" />
                <Skeleton className="h-80 rounded-xl" />
              </div>
            }
          >
            {(reports) =>
              reports.length === 0 ? (
                <Empty>{t("empty")}</Empty>
              ) : (
                <div className="grid gap-6 lg:grid-cols-2">
                  {reports.map((r) => (
                    <ReportCard key={`${r.id}-${r.title}-${r.pinned}`} report={r} />
                  ))}
                </div>
              )
            }
          </Async>
        </section>
      </div>
    </>
  );
}

/** The pinned reports on the dashboard; nothing when none are pinned. */
export function PinnedReports() {
  const t = useT(reportMessages);
  const version = useDataVersion("reports");
  const list = useApi(() => api.reports.list(true), [version]);
  const reports = list.data ?? [];
  if (reports.length === 0) return null;
  return (
    <section aria-label={t("pinnedSection")} className="flex flex-col gap-3">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 className="text-base font-medium">{t("pinnedSection")}</h2>
          <p className="text-sm text-muted">{t("pinnedHint")}</p>
        </div>
        <Link href="/reports" className={cardLinkClass}>
          {t("allReports")}
        </Link>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        {reports.map((r) => (
          <ReportCard key={`${r.id}-${r.title}-${r.pinned}`} report={r} compact />
        ))}
      </div>
    </section>
  );
}
