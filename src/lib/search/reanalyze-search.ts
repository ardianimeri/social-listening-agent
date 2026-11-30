import { prisma } from "@/lib/prisma";
import { analyzePosts, toLeadFields } from "@/lib/ai/analyze-posts";

export async function reanalyzeSearch(searchId: string) {
  const leads = await prisma.lead.findMany({ where: { searchId, status: "PENDING" } });

  const analyses = await analyzePosts(
    leads.map((lead) => ({ ...lead, matchedKeyword: lead.matchedKeyword ?? "" })),
  );

  await prisma.$transaction(
    leads.map((lead, i) => prisma.lead.update({ where: { id: lead.id }, data: toLeadFields(analyses[i]) })),
  );

  return leads.length;
}
