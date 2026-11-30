// Re-runs the AI on every lead of an existing search and updates the results.
// Used to test prompt improvements on the same posts, and later as a
// "Re-analyse" button in the UI.
import { prisma } from "@/lib/prisma";
import { analyzePosts, toLeadFields } from "@/lib/ai/analyze-posts";

export async function reanalyzeSearch(searchId: string) {
  // Only leads nobody has reviewed yet - never overwrite a human decision.
  const leads = await prisma.lead.findMany({ where: { searchId, status: "PENDING" } });

  // A Lead row already contains every field analyzePosts needs (content, author...).
  const analyses = await analyzePosts(
    leads.map((lead) => ({ ...lead, matchedKeyword: lead.matchedKeyword ?? "" })),
  );

  // Update all leads in ONE transaction: either every update is saved, or none.
  await prisma.$transaction(
    leads.map((lead, i) => prisma.lead.update({ where: { id: lead.id }, data: toLeadFields(analyses[i]) })),
  );

  return leads.length;
}
