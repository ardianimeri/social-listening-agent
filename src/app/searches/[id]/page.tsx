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
      <Link href="/" className="text-xs text-slate-500 hover:underline">
        ← New search
      </Link>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold">{search.keywords.join(", ")}</h1>
          <p className="mt-1 text-sm text-slate-600">
            {search.leads.length} posts found · {relevant.length} relevant · {toReview} waiting for review
            {notAnalysed.length > 0 && ` · ${notAnalysed.length} not analysed`}
          </p>
          {search.error && <p className="mt-1 text-sm text-red-600">Error: {search.error}</p>}
        </div>
        <ReanalyzeButton searchId={search.id} />
      </div>

      {relevant.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
          No relevant posts this time. Try more specific first-person phrases, e.g. &quot;we just had a baby&quot;.
        </p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {relevant.map((lead) => (
            <LeadCard key={lead.id} lead={lead} />
          ))}
        </div>
      )}

      {filteredOut.length > 0 && (
        <details className="rounded-xl border border-slate-200 bg-white p-4">
          <summary className="cursor-pointer text-sm font-medium">
            Filtered out by the AI ({filteredOut.length}): check its decisions
          </summary>
          <ul className="mt-4 divide-y divide-slate-100">
            {filteredOut.map((lead) => (
              <li key={lead.id} className="py-3 text-sm">
                <p className="line-clamp-2">{lead.content}</p>
                <p className="mt-1 text-xs italic text-slate-500">AI: {lead.reasoning}</p>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
