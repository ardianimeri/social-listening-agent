import type { CollectedPost, SourceAdapter } from "./types";

const BLUESKY_SERVER = "https://bsky.social";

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
  cachedToken = { accessJwt: data.accessJwt, expiresAt: Date.now() + 60 * 60 * 1000 };
  return data.accessJwt;
}

type BlueskyPost = {
  uri: string;
  author: { handle: string; displayName?: string; avatar?: string };
  record: { text?: string; createdAt?: string };
  indexedAt: string;
};

function toWebUrl(post: BlueskyPost): string {
  const rkey = post.uri.split("/").pop();
  return `https://bsky.app/profile/${post.author.handle}/post/${rkey}`;
}

async function searchPosts(keyword: string, limit: number, retried = false): Promise<CollectedPost[]> {
  const token = await getAccessToken();

  const params = new URLSearchParams({
    q: keyword,
    sort: "latest",
    limit: String(Math.min(limit, 100)),
    lang: "en",
  });

  const res = await fetch(`${BLUESKY_SERVER}/xrpc/app.bsky.feed.searchPosts?${params}`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (res.status === 401 && !retried) {
    cachedToken = null;
    return searchPosts(keyword, limit, true);
  }
  if (!res.ok) {
    throw new Error(`Bluesky search failed (${res.status}): ${await res.text()}`);
  }

  const data = (await res.json()) as { posts: BlueskyPost[] };

  return data.posts
    .filter((post) => post.record.text && post.record.text.trim().length > 0)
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
