import { prisma } from "@/lib/prisma";
import type { Platform } from "@/generated/prisma/enums";
import { adapters } from "@/lib/sources";
import type { CollectedPost } from "@/lib/sources/types";
import { analyzePosts, toLeadFields } from "@/lib/ai/analyze-posts";

const POSTS_PER_KEYWORD = 25;

export async function runSearch(keywords: string[], platforms: Platform[]) {
  const search = await prisma.search.create({ data: { keywords, platforms } });

  try {
    const jobs = platforms.flatMap((platform) => {
      const adapter = adapters[platform];
      return adapter ? keywords.map((keyword) => adapter.search(keyword, POSTS_PER_KEYWORD)) : [];
    });
    const settled = await Promise.allSettled(jobs);
    const collected = settled.flatMap((r) => (r.status === "fulfilled" ? r.value : []));
    settled
      .filter((r) => r.status === "rejected")
      .forEach((r) => console.error("Source search failed:", (r as PromiseRejectedResult).reason));

    const unique = new Map<string, CollectedPost>();
    for (const post of collected) unique.set(`${post.platform}:${post.externalId}`, post);

    const blocked = await prisma.blockedAuthor.findMany({ select: { platform: true, handle: true } });
    const blockedSet = new Set(blocked.map((b) => `${b.platform}:${b.handle}`));

    const existing = await prisma.lead.findMany({
      where: { externalId: { in: [...unique.values()].map((p) => p.externalId) } },
      select: { platform: true, externalId: true },
    });
    const existingSet = new Set(existing.map((e) => `${e.platform}:${e.externalId}`));

    const newPosts = [...unique.entries()]
      .filter(([key, post]) => !existingSet.has(key) && !blockedSet.has(`${post.platform}:${post.authorHandle}`))
      .map(([, post]) => post);

    const analyses = await analyzePosts(newPosts);

    await prisma.lead.createMany({
      data: newPosts.map((post, i) => ({
        ...post,
        searchId: search.id,
        ...toLeadFields(analyses[i]),
      })),
      skipDuplicates: true,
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
