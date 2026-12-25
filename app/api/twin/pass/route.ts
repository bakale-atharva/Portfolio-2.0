import { checkPassForRenewal, issuePass, PASS_MS } from "@/lib/twinPass";

/**
 * Gives a visitor their private pass for the Twin. Sending the old pass keeps
 * the same chat. Nothing is stored here, and no cookie is set.
 */
export async function POST(request: Request) {
  const old = request.headers.get("authorization")?.replace(/^Bearer /, "");
  // Vercel sets this header itself, so a visitor can't make up an address.
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim();
  const headers = { "cache-control": "no-store" };
  try {
    const visitor = old ? checkPassForRenewal(old) : null;
    return Response.json(
      { pass: issuePass(ip || "unknown", visitor?.id), lastsMs: PASS_MS },
      { headers },
    );
  } catch (error) {
    console.error("Twin pass:", error);
    return Response.json({ error: "resting" }, { status: 503, headers });
  }
}
