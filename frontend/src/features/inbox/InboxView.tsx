"use client";

import { ArrowRight, Check, CheckCheck, FileUp, Inbox, Landmark, Mail, RotateCcw, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { api, type InboxFilter, type InboxItem, type ParsedExpense } from "@/lib/api";
import { CATEGORIES } from "@/lib/categories";
import { categoryLabel, common } from "@/lib/commonMessages";
import { formatDate, formatDateTime, normalizeAmount } from "@/lib/format";
import { dataChanged, useApi, useDataVersion } from "@/lib/hooks";
import { useT } from "@/lib/i18n";
import { Swatch, categoryVar } from "@/components/charts";
import { DatePicker } from "@/components/pickers";
import { useToast, useWarningToasts } from "@/components/Toast";
import {
  Alert,
  Async,
  Badge,
  Button,
  Card,
  Empty,
  Field,
  Money,
  PageHeader,
  Segmented,
  SelectField,
  Skeleton,
  Spinner,
  buttonClass,
  cardLinkClass,
  errorMessage,
} from "@/components/ui";
import { EmailActions } from "./EmailActions";
import { messages } from "./messages";

const FILTERS: InboxFilter[] = ["pending", "approved", "rejected", "ignored", "failed", "all"];

const STATUS_TONE = {
  pending: "accent",
  approved: "positive",
  rejected: "neutral",
  ignored: "neutral",
  failed: "danger",
} as const;

const CURRENCIES = ["TRY", "USD", "EUR", "GBP"];

/** Tell the sidebar count (inbox) and expense views (expenses) that something changed. */
function announce(expenses: boolean) {
  dataChanged("inbox");
  if (expenses) dataChanged("expenses");
}

export function InboxView() {
  const [filter, setFilter] = useState<InboxFilter>("pending");
  const version = useDataVersion("inbox"); // reload when an import or another tab adds items
  const list = useApi(() => api.inbox.list(filter), [filter, version]);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [bulkBusy, setBulkBusy] = useState<"approve" | "reject" | null>(null);
  const notify = useToast();
  const t = useT(messages);

  const items = list.data ?? [];
  const selectable = items.filter((i) => i.status !== "approved");
  const chosen = selectable.filter((i) => selected.has(i.id)).map((i) => i.id);
  const allChosen = selectable.length > 0 && chosen.length === selectable.length;

  function replace(updated: InboxItem) {
    list.setData((prev) =>
      (prev ?? [])
        .map((i) => (i.id === updated.id ? updated : i))
        .filter((i) => filter === "all" || i.status === filter),
    );
    setSelected((s) => {
      const next = new Set(s);
      next.delete(updated.id);
      return next;
    });
  }

  async function bulk(action: "approve" | "reject") {
    if (chosen.length === 0) return;
    setBulkBusy(action);
    try {
      const res = action === "approve" ? await api.inbox.approveMany(chosen) : await api.inbox.rejectMany(chosen);
      notify(
        t(action === "approve" ? "bulkApproved" : "bulkRejected", { ok: res.succeeded, n: chosen.length }),
        res.failed ? "warning" : "success",
      );
      for (const r of res.results) {
        if (r.error) notify(t("itemError", { id: r.item_id, error: r.error }), "error");
        for (const w of r.warnings) notify(w, "warning");
      }
      setSelected(new Set());
      announce(action === "approve");
      list.reload();
    } catch (err) {
      notify(errorMessage(err), "error");
    } finally {
      setBulkBusy(null);
    }
  }

  return (
    <>
      <PageHeader
        title={t("title")}
        subtitle={t("subtitle")}
        actions={
          <div className="flex flex-wrap gap-2">
            <EmailActions />
            <Link
              href="/import"
              className={buttonClass("ghost")}
            >
              <FileUp aria-hidden className="size-4" /> {t("importStatement")}
            </Link>
          </div>
        }
      />

      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="-mx-1 max-w-full overflow-x-auto px-1 py-0.5">
            <Segmented
              label={t("filterLabel")}
              value={filter}
              options={FILTERS.map((f) => ({ value: f, label: t(`filter.${f}`) }))}
              onChange={(v) => {
                setFilter(v);
                setSelected(new Set());
              }}
            />
          </div>
          {list.data && list.data.length > 0 && (
            <p className="text-sm text-muted" aria-live="polite">
              {t("itemCount", { n: list.data.length })}
            </p>
          )}
        </div>

        <Async {...list} label={t("loading")} fallback={<InboxSkeleton />}>
          {(all) =>
            all.length === 0 ? (
              <Card>
                {filter === "pending" ? (
                  <Empty
                    icon={<CheckCheck />}
                    action={
                      <span className="flex flex-wrap justify-center gap-2">
                        <Link href="/import" className={cardLinkClass}>
                          {t("importLink")}
                        </Link>
                        <Link href="/settings" className={cardLinkClass}>
                          {t("connectGmail")}
                        </Link>
                      </span>
                    }
                  >
                    <span className="block text-base font-medium text-foreground">{t("emptyTitle")}</span>
                    <span className="mt-1 block">{t("emptyText")}</span>
                  </Empty>
                ) : (
                  <Empty icon={<Inbox />}>{t("emptyFiltered")}</Empty>
                )}
              </Card>
            ) : (
              <div className="overflow-hidden rounded-xl border border-border">
                {selectable.length > 1 && (
                  <div className="flex min-h-13 flex-wrap items-center gap-3 border-b border-border bg-card-hover px-4 py-2.5">
                    <label className="flex items-center gap-2.5 text-sm">
                      <input
                        type="checkbox"
                        checked={allChosen}
                        onChange={() => setSelected(allChosen ? new Set() : new Set(selectable.map((i) => i.id)))}
                        className="size-4 accent-[var(--accent)]"
                      />
                      {chosen.length > 0
                        ? t("selectedOf", { n: chosen.length, total: selectable.length })
                        : t("selectAll", { n: selectable.length })}
                    </label>
                    {chosen.length > 0 && (
                    <span className="ml-auto flex flex-wrap gap-2">
                      <Button size="sm" variant="ghost" disabled={chosen.length === 0 || bulkBusy !== null} onClick={() => bulk("reject")}>
                        {bulkBusy === "reject" ? <Spinner className="size-3.5" /> : <X aria-hidden className="size-3.5" />}
                        {t("rejectN", { n: chosen.length })}
                      </Button>
                      <Button size="sm" disabled={chosen.length === 0 || bulkBusy !== null} onClick={() => bulk("approve")}>
                        {bulkBusy === "approve" ? <Spinner className="size-3.5" /> : <Check aria-hidden className="size-3.5" />}
                        {t("approveN", { n: chosen.length })}
                      </Button>
                    </span>
                    )}
                  </div>
                )}
                <ul className="divide-y divide-border">
                  {all.map((item) => (
                    <InboxCard
                      key={`${item.id}-${item.status}`}
                      item={item}
                      selectable={selectable.length > 1}
                      showStatus={filter === "all"}
                      selected={selected.has(item.id)}
                      onToggle={() =>
                        setSelected((s) => {
                          const next = new Set(s);
                          if (next.has(item.id)) next.delete(item.id);
                          else next.add(item.id);
                          return next;
                        })
                      }
                      onChanged={replace}
                    />
                  ))}
                </ul>
              </div>
            )
          }
        </Async>
      </div>
    </>
  );
}

function InboxSkeleton() {
  return (
    <Skeleton className="h-72 rounded-xl" />
  );
}

type Draft = { merchant: string; expense_date: string; total: string; currency: string; category: string };

function draftOf(p: ParsedExpense | null): Draft {
  return {
    merchant: p?.merchant ?? "",
    expense_date: p?.expense_date ?? "",
    total: p?.total ?? "",
    currency: p?.currency ?? "TRY",
    category: p?.category ?? "",
  };
}

function InboxCard({
  item,
  selectable,
  showStatus,
  selected,
  onToggle,
  onChanged,
}: {
  item: InboxItem;
  selectable: boolean;
  showStatus: boolean;
  selected: boolean;
  onToggle: () => void;
  onChanged: (item: InboxItem) => void;
}) {
  const notify = useToast();
  const toastWarnings = useWarningToasts();
  const t = useT(messages);
  const [draft, setDraft] = useState<Draft>(() => draftOf(item.parsed));
  const [busy, setBusy] = useState<"approve" | "reject" | "save" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const original = draftOf(item.parsed);
  const dirty = (Object.keys(draft) as (keyof Draft)[]).some((k) => draft[k] !== original[k]);
  const editable = item.status !== "approved";
  // Rows stay one line high; the form opens on demand, or right away when nothing was read.
  const [editing, setEditing] = useState(editable && !item.parsed);
  const tc = useT(common);
  const received = item.source === "statement" ? formatDate(item.received_at) : formatDateTime(item.received_at);

  function parsedFromDraft(): ParsedExpense | null {
    const total = normalizeAmount(draft.total);
    if (!draft.merchant.trim()) {
      setError(t("errMerchant"));
      return null;
    }
    if (!total) {
      setError(t("errAmount"));
      return null;
    }
    return {
      merchant: draft.merchant.trim(),
      total,
      currency: draft.currency,
      expense_date: draft.expense_date || null,
      category: draft.category || null,
      items: item.parsed?.items ?? [],
    };
  }

  async function run(kind: "approve" | "reject" | "save", action: () => Promise<void>) {
    setBusy(kind);
    setError(null);
    try {
      await action();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(null);
    }
  }

  const save = () =>
    run("save", async () => {
      const parsed = parsedFromDraft();
      if (!parsed) return;
      onChanged(await api.inbox.edit(item.id, parsed));
      notify(t("savedToast"), "success");
      announce(false);
    });

  const approve = () =>
    run("approve", async () => {
      let parsed: ParsedExpense | undefined;
      if (dirty || !item.parsed) {
        const p = parsedFromDraft();
        if (!p) return;
        parsed = p;
      }
      const res = await api.inbox.approve(item.id, parsed);
      notify(t("approvedToast", { merchant: res.expense.merchant }), "success");
      toastWarnings(res.expense.warnings);
      onChanged(res.item);
      announce(true);
    });

  const reject = () =>
    run("reject", async () => {
      onChanged(await api.inbox.reject(item.id));
      notify(t("rejectedToast"), "info");
      announce(false);
    });

  const set = (k: keyof Draft) => (e: { target: { value: string } }) => setDraft((d) => ({ ...d, [k]: e.target.value }));
  const suggested = item.parsed?.category ?? null;
  const SourceIcon = item.source === "email" ? Mail : Landmark;

  return (
    <li className="px-4 py-4">
      <div className="flex items-start gap-3.5">
        {editable && selectable && (
          <input
            type="checkbox"
            checked={selected}
            onChange={onToggle}
            aria-label={t("selectItem", { title: item.title })}
            className="mt-1 size-4 shrink-0 accent-[var(--accent)]"
          />
        )}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <div className="min-w-0 flex-1 basis-60">
              <p className="flex flex-wrap items-center gap-2 text-[15px]">
                <span className="truncate font-medium">{item.title}</span>
                {showStatus && <Badge tone={STATUS_TONE[item.status]}>{t(`status.${item.status}`)}</Badge>}
              </p>
              <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[13px] text-muted">
                <SourceIcon aria-hidden className="size-3.5" />
                <span>
                  {item.source === "email" ? t("sourceEmail") : t("sourceStatement")}
                  {item.sender && `, ${item.sender}`}, {received}
                </span>
              </p>
            </div>
            {suggested && (
              <p className="inline-flex items-center gap-2 text-sm" title={editable ? t("suggested") : t("category")}>
                <Swatch color={categoryVar(suggested)} />
                {categoryLabel(suggested)}
              </p>
            )}
            {item.parsed && (
              <div className="w-28 text-right">
                <Money amount={item.parsed.total} currency={item.parsed.currency} className="text-[15px] font-medium tabular-nums" />
                {item.parsed.expense_date && <p className="text-[13px] text-muted">{formatDate(item.parsed.expense_date)}</p>}
              </div>
            )}
            {editable && (
              <div className="flex gap-2 max-sm:w-full">
                <Button size="sm" variant="subtle" aria-expanded={editing} onClick={() => setEditing((v) => !v)} disabled={busy !== null}>
                  {editing ? tc("close") : tc("edit")}
                </Button>
                <Button size="sm" variant="ghost" onClick={reject} disabled={busy !== null || item.status === "rejected"} className="max-sm:ml-auto">
                  {busy === "reject" && <Spinner className="size-3.5" />}
                  {t("reject")}
                </Button>
                <Button size="sm" onClick={approve} disabled={busy !== null}>
                  {busy === "approve" ? <Spinner className="size-3.5" /> : <Check aria-hidden className="size-3.5" />}
                  {dirty ? t("saveAndApprove") : t("approve")}
                </Button>
              </div>
            )}
          </div>

          {item.error && (
            <Alert tone="error" className="mt-3">
              {item.error}
            </Alert>
          )}

          {editable && editing && (
            <div className="mt-4 grid gap-3 rounded-lg bg-card-hover p-4 sm:grid-cols-6">
              <Field
                label={t("merchant")}
                value={draft.merchant}
                onChange={set("merchant")}
                maxLength={200}
                className="sm:col-span-3"
              />
              <Field
                label={t("amount")}
                value={draft.total}
                onChange={set("total")}
                inputMode="decimal"
                autoComplete="off"
                className="sm:col-span-2"
              />
              <SelectField label={t("currency")} value={draft.currency} onChange={set("currency")}>
                {(CURRENCIES.includes(draft.currency) ? CURRENCIES : [draft.currency, ...CURRENCIES]).map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </SelectField>
              <DatePicker
                label={t("date")}
                value={draft.expense_date}
                onChange={(day) => setDraft((d) => ({ ...d, expense_date: day }))}
                placeholder={t("noDate")}
                className="sm:col-span-3"
              />
              <SelectField label={t("category")} value={draft.category} onChange={set("category")} className="sm:col-span-3">
                <option value="">{t("letKasa")}</option>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {categoryLabel(c)}
                  </option>
                ))}
              </SelectField>
            </div>
          )}
          {!editable && item.parsed && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm">
                <span className="text-muted">
                  {item.decided_at
                    ? t("savedAsOn", { merchant: item.parsed.merchant, date: formatDateTime(item.decided_at) })
                    : t("savedAs", { merchant: item.parsed.merchant })}
                </span>
                {item.expense_id !== null && (
                  <Link href="/expenses" className={cardLinkClass}>
                    {t("inExpenses")} <ArrowRight aria-hidden className="size-3.5" />
                  </Link>
                )}
              </div>
          )}

          {item.excerpt && (
            <details className="group mt-2 text-[13px]">
              <summary className="inline-flex cursor-pointer list-none items-center gap-1 rounded-md text-muted hover:text-foreground [&::-webkit-details-marker]:hidden">
                <ArrowRight aria-hidden className="size-3.5 transition-transform group-open:rotate-90" />
                {item.source === "email" ? t("showEmail") : t("showStatement")}
              </summary>
              {/* Plain text only: email content is never rendered as HTML. */}
              <p className="mt-2 max-h-60 overflow-y-auto rounded-xl border border-border bg-background p-3 font-mono text-xs leading-relaxed whitespace-pre-wrap text-muted">
                {item.excerpt}
              </p>
            </details>
          )}

          {editable && dirty && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Button size="sm" variant="ghost" onClick={save} disabled={busy !== null}>
                {busy === "save" && <Spinner className="size-3.5" />} {t("saveChanges")}
              </Button>
              <Button size="sm" variant="subtle" onClick={() => setDraft(original)} disabled={busy !== null}>
                <RotateCcw aria-hidden className="size-3.5" /> {t("undo")}
              </Button>
            </div>
          )}
          <div aria-live="polite">
            {error && (
              <p role="alert" className="mt-2 text-sm text-danger">
                {error}
              </p>
            )}
          </div>
        </div>
      </div>
    </li>
  );
}
