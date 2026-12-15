"use client";

import { History, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { buttonClass } from "@/components/ui";
import { api } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { useApi, useDataVersion } from "@/lib/hooks";
import { useT } from "@/lib/i18n";
import { newConversation, openConversation, removeConversation } from "./chatStore";
import { messages } from "./messages";

/** Saved conversations: a column beside the chat on wide screens, a fold-out list on phones. */
export function ConversationList({ userId, current, busy }: { userId: string; current: string | null; busy: boolean }) {
  const t = useT(messages);
  const version = useDataVersion("chats");
  const list = useApi(() => api.listConversations(), [version]);
  const [confirming, setConfirming] = useState<string | null>(null);
  const items = list.data ?? [];

  const body = (
    <div className="flex min-h-0 flex-col gap-2">
      <button
        type="button"
        disabled={busy}
        onClick={() => newConversation(userId)}
        className={buttonClass("ghost")}
      >
        <Plus aria-hidden className="size-4" /> {t("newConversation")}
      </button>
      {list.data !== null && items.length === 0 && <p className="px-1 py-2 text-xs text-muted">{t("noHistory")}</p>}
      <ul className="mt-1 flex min-h-0 flex-col gap-0.5 overflow-y-auto max-lg:max-h-[50vh]">
        {items.map((c) => {
          const active = c.id === current;
          return (
            <li key={c.id} className="group relative">
              <button
                type="button"
                disabled={busy}
                aria-current={active ? "true" : undefined}
                onClick={() => void openConversation(userId, c.id)}
                className={`w-full rounded-lg px-2.5 py-2 pr-9 text-left text-sm transition-colors disabled:opacity-60 ${
                  active ? "bg-foreground/[0.06]" : "hover:bg-foreground/[0.04]"
                }`}
              >
                <span className={`block truncate ${active ? "font-medium" : ""}`}>{c.title}</span>
                <span className="block text-[13px] text-muted">{formatDateTime(c.updated_at)}</span>
              </button>
              {confirming === c.id ? (
                <span className="absolute inset-y-1 right-1 flex items-center gap-1 rounded-md bg-card px-1 shadow-card">
                  <button
                    type="button"
                    onClick={() => {
                      setConfirming(null);
                      void removeConversation(userId, c.id);
                    }}
                    className="rounded px-1.5 py-0.5 text-xs font-medium text-danger hover:bg-danger/10"
                  >
                    {t("deleteChat")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirming(null)}
                    className="rounded px-1.5 py-0.5 text-xs text-muted hover:bg-foreground/5"
                  >
                    {t("keep")}
                  </button>
                </span>
              ) : (
                <button
                  type="button"
                  aria-label={t("deleteNamed", { title: c.title })}
                  onClick={() => setConfirming(c.id)}
                  className="absolute top-1/2 right-1.5 inline-flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-muted opacity-0 transition group-hover:opacity-100 hover:bg-foreground/5 hover:text-danger focus-visible:opacity-100"
                >
                  <Trash2 className="size-3.5" />
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );

  return (
    <>
      <aside aria-label={t("history")} className="hidden w-64 shrink-0 flex-col gap-4 border-r border-border p-4 pt-8 lg:flex">
        <h1 className="px-1 text-xl leading-tight font-medium tracking-tight">{t("title")}</h1>
        {body}
      </aside>
      <details className="shrink-0 border-b border-border px-4 py-2.5 lg:hidden">
        <summary className="flex cursor-pointer items-center gap-2 text-sm font-medium">
          <History aria-hidden className="size-4 text-muted" /> {t("history")}
          {items.length > 0 && <span className="text-xs text-muted">({items.length})</span>}
        </summary>
        <div className="mt-3">{body}</div>
      </details>
    </>
  );
}
