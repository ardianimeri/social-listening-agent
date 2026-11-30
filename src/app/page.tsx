import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { SearchForm } from "@/components/search-form";
import { PLATFORM_LABELS } from "@/lib/labels";
import { formatDateTime } from "@/lib/format";

export default function HomePage() {
  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
      <section className="min-w-0 space-y-4">
        <div>
          <h1 className="text-xl font-semibold sm:text-2xl">Find people going through life events</h1>
          <p className="mt-1 text-sm text-slate-600">
            Search public posts, let the AI pick out real life events, then review and edit every suggested reply
            before you send it yourself.
          </p>
        </div>
        <SearchForm />
      </section>

      <aside className="min-w-0 space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Recent searches</h2>
        <Suspense fallback={<p className="text-sm text-slate-400">Loading…</p>}>
          <RecentSearches />
        </Suspense>
      </aside>
    </div>
  );
}

async function RecentSearches() {
  await connection();

  const searches = await prisma.search.findMany({
    orderBy: { createdAt: "desc" },
    take: 10,
    include: { _count: { select: { leads: { where: { isRelevant: true } } } } },
  });

  if (searches.length === 0) {
    return <p className="text-sm text-slate-400">No searches yet.</p>;
  }

  return (
    <ul className="space-y-2">
      {searches.map((search) => (
        <li key={search.id}>
          <Link
            href={`/searches/${search.id}`}
            className="block rounded-lg border border-slate-200 bg-white p-3 hover:border-rose-300"
          >
            <p className="truncate text-sm font-medium">{search.keywords.join(", ")}</p>
            <p className="mt-1 text-xs text-slate-500">
              {search.platforms.map((p) => PLATFORM_LABELS[p]).join(", ")} · {search._count.leads} relevant ·{" "}
              {search.status === "FAILED" ? <span className="text-red-600">failed</span> : formatDateTime(search.createdAt)}
            </p>
          </Link>
        </li>
      ))}
    </ul>
  );
}
