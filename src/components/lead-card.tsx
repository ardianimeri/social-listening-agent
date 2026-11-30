"use client";
import { useState, useTransition } from "react";
import type { Lead } from "@/generated/prisma/client";
import { blockAuthor, updateLeadStatus, type ActionResult } from "@/app/actions";
import { LIFE_EVENT_LABELS, PLATFORM_LABELS, STATUS_LABELS } from "@/lib/labels";
import { formatDate } from "@/lib/format";

const MAX_REPLY_LENGTH = 300;

const SENSITIVITY_STYLES = {
  LOW: "bg-emerald-50 text-emerald-700",
  MEDIUM: "bg-amber-50 text-amber-700",
  HIGH: "bg-red-50 text-red-700",
} as const;

const STATUS_STYLES = {
  PENDING: "bg-slate-100 text-slate-700",
  APPROVED: "bg-blue-50 text-blue-700",
  CONTACTED: "bg-emerald-50 text-emerald-700",
  REJECTED: "bg-slate-100 text-slate-400",
} as const;

export function LeadCard({ lead }: { lead: Lead }) {
  const [reply, setReply] = useState(lead.finalReply ?? lead.suggestedReply ?? "");
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [pending, startTransition] = useTransition();

  function run(action: () => Promise<ActionResult>) {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (result.error) setError(result.error);
    });
  }

  async function copyReply() {
    try {
      await navigator.clipboard.writeText(reply);
      setCopied(true);
    } catch {
      setError("Couldn't copy automatically. Select the reply text and copy it by hand.");
    }
  }

  const isLocked = lead.status === "CONTACTED" || lead.status === "REJECTED";

  return (
    <article className={`min-w-0 rounded-xl border bg-white p-4 shadow-sm sm:p-5 ${lead.sensitivity === "HIGH" ? "border-red-200" : "border-slate-200"}`}>
      <header className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          {lead.authorAvatar ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={lead.authorAvatar} alt="" className="h-10 w-10 shrink-0 rounded-full" />
          ) : (
            <div className="h-10 w-10 shrink-0 rounded-full bg-slate-200" />
          )}
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{lead.authorName ?? lead.authorHandle}</p>
            <p className="truncate text-xs text-slate-500">
              @{lead.authorHandle} · {PLATFORM_LABELS[lead.platform]} · {formatDate(lead.postedAt)}
            </p>
          </div>
        </div>
        <a href={lead.url} target="_blank" rel="noopener noreferrer" className="shrink-0 py-1 text-sm text-rose-600 hover:underline sm:text-xs">
          Open post ↗
        </a>
      </header>

      <p className="mt-4 whitespace-pre-line text-sm [overflow-wrap:anywhere]">{lead.content}</p>

      <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
        {lead.lifeEvent && (
          <span className="rounded-full bg-rose-50 px-2 py-0.5 font-medium text-rose-700">{LIFE_EVENT_LABELS[lead.lifeEvent]}</span>
        )}
        {lead.confidence !== null && (
          <span className="rounded-full bg-slate-100 px-2 py-0.5">{Math.round(lead.confidence * 100)}% confident</span>
        )}
        {lead.sensitivity && (
          <span className={`rounded-full px-2 py-0.5 ${SENSITIVITY_STYLES[lead.sensitivity]}`}>{lead.sensitivity} sensitivity</span>
        )}
        <span className={`ml-auto rounded-full px-2 py-0.5 font-medium ${STATUS_STYLES[lead.status]}`}>{STATUS_LABELS[lead.status]}</span>
      </div>
      {lead.reasoning && <p className="mt-2 text-xs italic text-slate-500">AI: {lead.reasoning}</p>}

      {lead.sensitivity === "HIGH" && (
        <p className="mt-3 rounded-lg bg-red-50 p-2 text-xs text-red-700">
          Sensitive situation. Consider whether reaching out is appropriate at all, and never mention products.
        </p>
      )}

      <div className="mt-4 space-y-1">
        <textarea
          value={reply}
          onChange={(e) => setReply(e.target.value)}
          disabled={isLocked || lead.status === "APPROVED"}
          rows={3}
          className="w-full rounded-lg border border-slate-300 p-3 text-base disabled:bg-slate-50 disabled:text-slate-500 sm:text-sm"
        />
        <p className={`text-right text-xs ${reply.length > MAX_REPLY_LENGTH ? "text-red-600" : "text-slate-400"}`}>
          {reply.length}/{MAX_REPLY_LENGTH}
        </p>
      </div>

      {error && <p className="mt-2 text-xs text-red-600">{error}</p>}

      <div className="mt-3 flex flex-wrap gap-2">
        {lead.status === "PENDING" && (
          <>
            <ActionButton primary disabled={pending || reply.length > MAX_REPLY_LENGTH} onClick={() => run(() => updateLeadStatus(lead.id, "APPROVED", reply))}>
              Approve reply
            </ActionButton>
            <ActionButton disabled={pending} onClick={() => run(() => updateLeadStatus(lead.id, "REJECTED"))}>
              Reject
            </ActionButton>
            <ActionButton disabled={pending} onClick={() => run(() => blockAuthor(lead.id))}>
              Do not contact
            </ActionButton>
          </>
        )}
        {lead.status === "APPROVED" && (
          <>
            <ActionButton primary onClick={copyReply}>
              {copied ? "Copied ✓" : "Copy reply"}
            </ActionButton>
            <a
              href={lead.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 rounded-lg border border-rose-300 px-3 py-2.5 text-center text-sm font-medium text-rose-700 hover:bg-rose-50 sm:flex-none sm:py-1.5 sm:text-xs"
            >
              Open post to reply ↗
            </a>
            <ActionButton disabled={pending} onClick={() => run(() => updateLeadStatus(lead.id, "CONTACTED"))}>
              I sent it ✓
            </ActionButton>
            <ActionButton disabled={pending} onClick={() => run(() => updateLeadStatus(lead.id, "PENDING"))}>
              Edit again
            </ActionButton>
          </>
        )}
        {lead.status === "REJECTED" && (
          <ActionButton disabled={pending} onClick={() => run(() => updateLeadStatus(lead.id, "PENDING"))}>
            Undo
          </ActionButton>
        )}
      </div>
    </article>
  );
}

function ActionButton({
  children,
  onClick,
  disabled,
  primary,
}: {
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  primary?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`flex-1 rounded-lg px-3 py-2.5 text-sm font-medium disabled:opacity-50 sm:flex-none sm:py-1.5 sm:text-xs ${
        primary ? "bg-rose-600 text-white hover:bg-rose-700" : "border border-slate-300 hover:bg-slate-100"
      }`}
    >
      {children}
    </button>
  );
}
