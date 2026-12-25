import { httpRouter } from "convex/server";
import { internal } from "./_generated/api";
import { httpAction } from "./_generated/server";
import { searchPublished } from "./twinSearch";

/**
 * Requests from the eve Twin's server, which proves itself with `TWIN_SECRET`.
 * The functions behind these addresses are internal, so a browser can't call
 * them.
 */
const http = httpRouter();

function fromAgent(request: Request) {
  const secret = process.env.TWIN_SECRET;
  return (
    !!secret &&
    secret.length >= 32 &&
    request.headers.get("authorization") === `Bearer ${secret}`
  );
}

http.route({
  path: "/twin/take",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    if (!fromAgent(request)) return new Response(null, { status: 401 });
    const body = (await request.json()) as Record<string, unknown> | null;
    const { visitor, network, stop } = body ?? {};
    if (
      typeof visitor !== "string" ||
      typeof network !== "string" ||
      typeof stop !== "boolean"
    ) {
      return new Response(null, { status: 400 });
    }
    return Response.json(
      await ctx.runMutation(internal.twinLimits.take, {
        visitor,
        network,
        stop,
      }),
    );
  }),
});

http.route({
  path: "/twin/search",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    if (!fromAgent(request)) return new Response(null, { status: 401 });
    const body = (await request.json()) as Record<string, unknown> | null;
    const query = body?.query;
    if (typeof query !== "string" || !query.trim() || query.length > 1000) {
      return new Response(null, { status: 400 });
    }
    return Response.json(await searchPublished(ctx, query));
  }),
});

http.route({
  path: "/twin/site",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    if (!fromAgent(request)) return new Response(null, { status: 401 });
    return Response.json(await ctx.runQuery(internal.twinSearch.site, {}));
  }),
});

export default http;
