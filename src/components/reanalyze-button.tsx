"use client";
import { useTransition } from "react";
import { reanalyze } from "@/app/actions";

export function ReanalyzeButton({ searchId }: { searchId: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => startTransition(() => reanalyze(searchId))}
      className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs hover:bg-slate-100 disabled:opacity-60"
    >
      {pending ? "Re-analysing…" : "Re-analyse with AI"}
    </button>
  );
}
