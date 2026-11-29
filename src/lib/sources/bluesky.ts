// Bluesky adapter: searches public posts through Bluesky's OFFICIAL API
// (the AT Protocol endpoint app.bsky.feed.searchPosts).
// Docs: https://docs.bsky.app/docs/api/app-bsky-feed-search-posts
import type { CollectedPost, SourceAdapter } from "./types";

// bsky.social is the main Bluesky server. Logged-in requests sent here are
// forwarded to the Bluesky "AppView", which runs the search.
const BLUESKY_SERVER = "https://bsky.social";

// ---------- Login (session) ----------

// We log in with an APP PASSWORD (not the real account password) and get an
// access token (JWT). We keep it in memory so we don't log in on every search -
// Bluesky rate-limits logins.
let cachedToken: { accessJwt: string; expiresAt: number } | null = null;

async function getAccessToken(): Promise<string> {
  if (cachedToken && cachedToken.expiresAt > Date.now()) {
    return cachedToken.accessJwt;
  }

  const identifier = process.env.BLUESKY_HANDLE;
  const password = process.env.BLUESKY_APP_PASSWORD;
  if (!identifier || !password) {
    throw new Error("BLUESKY_HANDLE and BLUESKY_APP_PASSWORD must be set in .env");
  }

  const res = await fetch(`${BLUESKY_SERVER}/xrpc/com.atproto.server.createSession`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ identifier, password }),
  });
  if (!res.ok) {
    throw new Error(`Bluesky login failed (${res.status}): ${await res.text()}`);
  }

  const data = (await res.json()) as { accessJwt: string };
  // Access tokens are short-lived; we reuse ours for 1 hour, then log in again.
  cachedToken = { accessJwt: data.accessJwt, expiresAt: Date.now() + 60 * 60 * 1000 };
  return data.accessJwt;
}

// ---------- Search ----------

// The parts of Bluesky's response we actually use.
type BlueskyPost = {
  uri: string; // e.g. "at://did:plc:abc123/app.bsky.feed.post/3kxyz"
  author: { handle: string; displayName?: string; avatar?: string };
  record: { text?: string; createdAt?: string };
  indexedAt: string;
};

// A post's "uri" is an internal ID. To get a normal web link we need the
// last part of it (the "record key"): .../app.bsky.feed.post/<rkey>
function toWebUrl(post: BlueskyPost): string {
  const rkey = post.uri.split("/").pop();
  return `https://bsky.app/profile/${post.author.handle}/post/${rkey}`;
}

async function searchPosts(keyword: string, limit: number, retried = false): Promise<CollectedPost[]> {
  const token = await getAccessToken();

  const params = new URLSearchParams({
    q: keyword, // works for plain words and for #hashtags
    sort: "latest", // newest first - fresh posts are the ones worth replying to
    limit: String(Math.min(limit, 100)), // the API allows at most 100 per call
    lang: "en", // English posts only, for now
  });

  const res = await fetch(`${BLUESKY_SERVER}/xrpc/app.bsky.feed.searchPosts?${params}`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  // If our cached token expired early, log in again once and retry.
  if (res.status === 401 && !retried) {
    cachedToken = null;
    return searchPosts(keyword, limit, true);
  }
  if (!res.ok) {
    throw new Error(`Bluesky search failed (${res.status}): ${await res.text()}`);
  }

  const data = (await res.json()) as { posts: BlueskyPost[] };

  return data.posts
    .filter((post) => post.record.text && post.record.text.trim().length > 0) // skip image-only posts
    .map((post) => ({
      platform: "BLUESKY" as const,
      externalId: post.uri,
      url: toWebUrl(post),
      authorHandle: post.author.handle,
      authorName: post.author.displayName || null,
      authorAvatar: post.author.avatar || null,
      content: post.record.text!,
      postedAt: new Date(post.record.createdAt ?? post.indexedAt),
      matchedKeyword: keyword,
    }));
}

export const blueskyAdapter: SourceAdapter = {
  platform: "BLUESKY",
  search: (keyword, limit) => searchPosts(keyword, limit),
};
