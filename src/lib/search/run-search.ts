// The full search pipeline:
//   1. create a Search row        4. ask the AI about the new posts
//   2. collect posts per keyword  5. save everything as Leads
//   3. drop duplicates, blocked authors and posts we already have
import { prisma } from "@/lib/prisma";
import type { Platform } from "@/generated/prisma/enums";
import { adapters } from "@/lib/sources";
import type { CollectedPost } from "@/lib/sources/types";
import { analyzePosts, toLeadFields } from "@/lib/ai/analyze-posts";

const POSTS_PER_KEYWORD = 25;

export async function runSearch(keywords: string[], platforms: Platform[]) {
  // 1. Record the search first, so even a failed search shows up in history.
  const search = await prisma.search.create({ data: { keywords, platforms } });

  try {
    // 2. Every (platform, keyword) pair runs IN PARALLEL with Promise.allSettled.
    //    allSettled (not Promise.all) means one failing platform doesn't
    //    cancel the others - we keep whatever succeeded.
    const jobs = platforms.flatMap((platform) => {
      const adapter = adapters[platform];
      return adapter ? keywords.map((keyword) => adapter.search(keyword, POSTS_PER_KEYWORD)) : [];
    });
    const settled = await Promise.allSettled(jobs);
    const collected = settled.flatMap((r) => (r.status === "fulfilled" ? r.value : []));
    settled
      .filter((r) => r.status === "rejected")
      .forEach((r) => console.error("Source search failed:", (r as PromiseRejectedResult).reason));

    // 3a. The same post can match two keywords - keep it once.
    const unique = new Map<string, CollectedPost>();
    for (const post of collected) unique.set(`${post.platform}:${post.externalId}`, post);

    // 3b. Skip people on the "Do not contact" list.
    const blocked = await prisma.blockedAuthor.findMany({ select: { platform: true, handle: true } });
    const blockedSet = new Set(blocked.map((b) => `${b.platform}:${b.handle}`));

    // 3c. Skip posts already saved by an earlier search (never contact someone twice,
    //     and don't pay the AI to analyse the same post again).
    const existing = await prisma.lead.findMany({
      where: { externalId: { in: [...unique.values()].map((p) => p.externalId) } },
      select: { platform: true, externalId: true },
    });
    const existingSet = new Set(existing.map((e) => `${e.platform}:${e.externalId}`));

    const newPosts = [...unique.entries()]
      .filter(([key, post]) => !existingSet.has(key) && !blockedSet.has(`${post.platform}:${post.authorHandle}`))
      .map(([, post]) => post);

    // 4. AI analysis (one result per post, null if the AI call failed).
    const analyses = await analyzePosts(newPosts);

    // 5. Save every post. Irrelevant ones are kept too (marked isRelevant=false)
    //    so a reviewer can check what the AI filtered out.
    await prisma.lead.createMany({
      data: newPosts.map((post, i) => ({
        ...post,
        searchId: search.id,
        ...toLeadFields(analyses[i]),
      })),
      skipDuplicates: true, // safety net if two searches run at the same moment
    });

    return prisma.search.update({ where: { id: search.id }, data: { status: "COMPLETED" } });
  } catch (error) {
    await prisma.search.update({
      where: { id: search.id },
      data: { status: "FAILED", error: (error as Error).message },
    });
    throw error;
  }
}
