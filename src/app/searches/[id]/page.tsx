import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { LeadCard } from "@/components/lead-card";
import { ReanalyzeButton } from "@/components/reanalyze-button";

type Props = { params: Promise<{ id: string }> };

export default function SearchPage({ params }: Props) {
  return (
    <Suspense fallback={<p className="text-sm text-slate-400">Loading leads…</p>}>
      <SearchResults params={params} />
    </Suspense>
  );
}

async function SearchResults({ params }: Props) {
  const { id } = await params;

  const search = await prisma.search.findUnique({
    where: { id },
    include: {
      leads: { orderBy: [{ status: "asc" }, { confidence: "desc" }] },
    },
  });
  if (!search) notFound();

  const relevant = search.leads.filter((l) => l.isRelevant);
  const filteredOut = search.leads.filter((l) => l.isRelevant === false);
  const notAnalysed = search.leads.filter((l) => l.isRelevant === null);
  const toReview = relevant.filter((l) => l.status === "PENDING").length;

  return (
    <div className="space-y-6">
      <Link href="/" className="inline-block py-1 text-sm text-slate-500 hover:underline sm:text-xs">
        ← New search
      </Link>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="break-words text-lg font-semibold sm:text-xl">{search.keywords.join(", ")}</h1>
          <p className="mt-1 text-sm text-slate-600">
            {search.leads.length} posts found · {relevant.length} relevant · {toReview} waiting for review
            {notAnalysed.length > 0 && ` · ${notAnalysed.length} not analysed`}
          </p>
          {search.error && <p className="mt-1 text-sm text-red-600">Error: {search.error}</p>}
        </div>
        <ReanalyzeButton searchId={search.id} />
      </div>

      {relevant.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500 sm:p-8">
          No relevant posts this time. Try more specific first-person phrases, e.g. &quot;we just had a baby&quot;.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {relevant.map((lead) => (
            <LeadCard key={lead.id} lead={lead} />
          ))}
        </div>
      )}

      {filteredOut.length > 0 && (
        <details className="rounded-xl border border-slate-200 bg-white p-4">
          <summary className="cursor-pointer py-1 text-sm font-medium">
            Filtered out by the AI ({filteredOut.length}): check its decisions
          </summary>
          <ul className="mt-4 divide-y divide-slate-100">
            {filteredOut.map((lead) => (
              <li key={lead.id} className="py-3 text-sm">
                <p className="line-clamp-2 [overflow-wrap:anywhere]">{lead.content}</p>
                <p className="mt-1 text-xs italic text-slate-500">AI: {lead.reasoning}</p>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
