"use server";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { refresh } from "next/cache";
import { prisma } from "@/lib/prisma";
import { Platform, LeadStatus } from "@/generated/prisma/enums";
import { runSearch } from "@/lib/search/run-search";
import { reanalyzeSearch } from "@/lib/search/reanalyze-search";
import { SESSION_COOKIE, SESSION_MAX_AGE_SECONDS, createSessionToken, isCorrectPassword } from "@/lib/auth";
import { requireSession } from "@/lib/session";

export type LoginFormState = { error: string | null };

export async function login(_prev: LoginFormState, formData: FormData): Promise<LoginFormState> {
  const password = String(formData.get("password") ?? "");

  if (!isCorrectPassword(password)) {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    return { error: "Wrong password." };
  }

  (await cookies()).set(SESSION_COOKIE, createSessionToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
  redirect("/");
}

export async function logout() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/login");
}

const MAX_KEYWORDS = 10;

export type SearchFormState = { error: string | null };

export async function startSearch(_prev: SearchFormState, formData: FormData): Promise<SearchFormState> {
  await requireSession();
  const keywords = [
    ...new Set(
      String(formData.get("keywords") ?? "")
        .split(/[\n,]/)
        .map((k) => k.trim())
        .filter(Boolean),
    ),
  ];
  const platforms = formData.getAll("platforms").map(String).filter((p): p is Platform => p in Platform);

  if (keywords.length === 0) return { error: "Enter at least one keyword or hashtag." };
  if (keywords.length > MAX_KEYWORDS) return { error: `Use at most ${MAX_KEYWORDS} keywords per search.` };
  if (platforms.length === 0) return { error: "Choose at least one platform." };

  let searchId: string;
  try {
    const search = await runSearch(keywords, platforms);
    searchId = search.id;
  } catch (error) {
    return { error: `Search failed: ${(error as Error).message}` };
  }
  redirect(`/searches/${searchId}`);
}

export async function reanalyze(searchId: string) {
  await requireSession();
  await reanalyzeSearch(searchId);
  refresh();
}

export type ActionResult = { error: string | null };

export async function updateLeadStatus(leadId: string, status: LeadStatus, finalReply?: string): Promise<ActionResult> {
  await requireSession();
  if (!(status in LeadStatus)) return { error: "Invalid status." };

  const reply = finalReply?.trim();
  if (status === "APPROVED" && !reply) return { error: "Write a reply before approving." };

  await prisma.lead.update({
    where: { id: leadId },
    data: {
      status,
      reviewedAt: new Date(),
      ...(reply !== undefined ? { finalReply: reply } : {}),
    },
  });
  refresh();
  return { error: null };
}

export async function blockAuthor(leadId: string): Promise<ActionResult> {
  await requireSession();
  const lead = await prisma.lead.findUnique({ where: { id: leadId } });
  if (!lead) return { error: "Lead not found." };

  await prisma.$transaction([
    prisma.blockedAuthor.upsert({
      where: { platform_handle: { platform: lead.platform, handle: lead.authorHandle } },
      create: { platform: lead.platform, handle: lead.authorHandle, reason: "Marked 'Do not contact' by reviewer" },
      update: {},
    }),
    prisma.lead.updateMany({
      where: { platform: lead.platform, authorHandle: lead.authorHandle, status: { in: ["PENDING", "APPROVED"] } },
      data: { status: "REJECTED", reviewedAt: new Date() },
    }),
  ]);
  refresh();
  return { error: null };
}
