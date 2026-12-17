// Cloudflare Pages. Set GEMINI_MODEL and GEMINI_API_KEY on the server only.
export async function onRequestPost({ request, env }) {
  const fail = (status) => new Response(null, { status });
  if (request.headers.get("origin") !== new URL(request.url).origin)
    return fail(403);
  if (!env.GEMINI_API_KEY || !env.GEMINI_MODEL) return fail(503);
  if (Number(request.headers.get("content-length") || Infinity) > 2048)
    return fail(413);
  const { question } = (await request.json().catch(() => null)) || {};
  if (typeof question !== "string" || !question.trim() || question.length > 200)
    return fail(400);
  try {
    const model = encodeURIComponent(env.GEMINI_MODEL);
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: "POST",
        signal: AbortSignal.timeout(8000),
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": env.GEMINI_API_KEY,
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [
              {
                text: "永田右京のサイトで質問に合う画面を構成。関連の強い順に1〜4個のIDをJSON配列で返す。budget=バスの採算試算、transport=交通政策と補助方式の論文、ai=AIと公共政策の研究、projects=協働事業、contact=相談。無関係なら空配列。",
              },
            ],
          },
          contents: [{ role: "user", parts: [{ text: question }] }],
          generationConfig: {
            responseMimeType: "application/json",
            responseSchema: {
              type: "ARRAY",
              items: {
                type: "STRING",
                enum: ["budget", "transport", "ai", "projects", "contact"],
              },
            },
          },
        }),
      },
    );
    if (!res.ok) return fail(502);
    const ids = JSON.parse(
      (await res.json()).candidates[0].content.parts[0].text,
    );
    if (!Array.isArray(ids)) return fail(502);
    return Response.json(
      ids
        .filter((x) =>
          ["budget", "transport", "ai", "projects", "contact"].includes(x),
        )
        .slice(0, 4),
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return fail(502);
  }
}
