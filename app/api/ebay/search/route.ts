import { NextRequest, NextResponse } from "next/server";
import { ebayConfigured, searchEbay } from "../../../../lib/ebay";

export const runtime = "nodejs";

/**
 * GET /api/ebay/search?q=wireless+mouse
 * Server-side proxy so the eBay client secret never reaches the browser.
 * Returns 503 until EBAY_CLIENT_ID / EBAY_CLIENT_SECRET are configured
 * (locally in .env.local, in production via Vercel environment variables).
 */
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim();
  if (!q) {
    return NextResponse.json({ error: "Missing q parameter" }, { status: 400 });
  }
  if (!ebayConfigured()) {
    return NextResponse.json(
      { error: "eBay API not configured yet" },
      { status: 503 },
    );
  }
  try {
    const result = await searchEbay(q);
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "eBay API error" },
      { status: 502 },
    );
  }
}
