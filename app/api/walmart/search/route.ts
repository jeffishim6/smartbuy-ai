import { NextRequest, NextResponse } from "next/server";
import { searchWalmart, walmartConfigured } from "../../../../lib/walmart";

export const runtime = "nodejs";

/**
 * GET /api/walmart/search?q=wireless+mouse
 * Server-side proxy so the Walmart private key never reaches the browser.
 * Returns 503 until WALMART_CONSUMER_ID / WALMART_PRIVATE_KEY are configured
 * (locally in .env.local, in production via Vercel environment variables).
 */
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim();
  if (!q) {
    return NextResponse.json({ error: "Missing q parameter" }, { status: 400 });
  }
  if (!walmartConfigured()) {
    return NextResponse.json(
      { error: "Walmart API not configured yet" },
      { status: 503 },
    );
  }
  try {
    const result = await searchWalmart(q);
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Walmart API error" },
      { status: 502 },
    );
  }
}
