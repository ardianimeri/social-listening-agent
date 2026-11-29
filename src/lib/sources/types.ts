// Shared types for every social platform we search ("source").
// Each platform gets its own adapter file that turns that platform's
// API response into the same CollectedPost shape, so the rest of the
// app never needs to know which platform a post came from.
import type { Platform } from "@/generated/prisma/enums";

// One public post, normalised to our own format.
export type CollectedPost = {
  platform: Platform;
  externalId: string; // the post's unique ID on that platform
  url: string; // link a reviewer can open in the browser
  authorHandle: string;
  authorName: string | null;
  authorAvatar: string | null;
  content: string;
  postedAt: Date;
  matchedKeyword: string; // which of the user's keywords found this post
};

// The contract every platform adapter must follow.
// Adding Mastodon or Reddit later = one new file that implements this.
export interface SourceAdapter {
  platform: Platform;
  search(keyword: string, limit: number): Promise<CollectedPost[]>;
}
