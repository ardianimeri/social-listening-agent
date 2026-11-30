import type { Platform } from "@/generated/prisma/enums";

export type CollectedPost = {
  platform: Platform;
  externalId: string;
  url: string;
  authorHandle: string;
  authorName: string | null;
  authorAvatar: string | null;
  content: string;
  postedAt: Date;
  matchedKeyword: string;
};

export interface SourceAdapter {
  platform: Platform;
  search(keyword: string, limit: number): Promise<CollectedPost[]>;
}
