// TEMPORARY test endpoint - lets us check the Bluesky adapter in the browser:
//   http://localhost:3000/api/debug/bluesky?q=new%20baby
// We will delete this file once the real search flow exists.
import type { NextRequest } from "next/server";
import { blueskyAdapter } from "@/lib/sources/bluesky";

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get("q") ?? "new baby";
  try {
    const posts = await blueskyAdapter.search(q, 10);
    return Response.json({ query: q, count: posts.length, posts });
  } catch (error) {
    return Response.json({ error: (error as Error).message }, { status: 500 });
  }
}
