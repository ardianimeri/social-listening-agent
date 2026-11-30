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
      className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm hover:bg-slate-100 disabled:opacity-60 sm:w-auto sm:py-1.5 sm:text-xs"
    >
      {pending ? "Re-analysing…" : "Re-analyse with AI"}
    </button>
  );
}
