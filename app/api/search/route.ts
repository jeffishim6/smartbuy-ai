import { NextRequest, NextResponse } from "next/server";
import { liveSearch } from "../../../lib/live-search";

export const runtime = "nodejs";

/**
 * GET /api/search?q=wireless+headphones
 * Unified live search across every configured store (eBay, Walmart),
 * grouped into matched products. Stores without API keys yet are reported
 * as configured:false instead of erroring, so the UI can fall back to demo
 * data until approvals land.
 */
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim();
  if (!q) {
    return NextResponse.json({ error: "Missing q parameter" }, { status: 400 });
  }
  const result = await liveSearch(q.slice(0, 100));
  return NextResponse.json(result);
}
