import { getStore } from "@netlify/blobs";

// Room keys look like "pulse:KJ4M" — game id, colon, four-character code.
const KEY = /^[a-z]+:[A-Z0-9]{4}$/;
const MAX_BYTES = 300 * 1024;

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" }
  });
}

export default async (req) => {
  const store = getStore({ name: "watercooler", consistency: "strong" });

  if (req.method === "GET") {
    const key = new URL(req.url).searchParams.get("key") || "";
    if (!KEY.test(key)) return json({ error: "bad_key" }, 400);
    const rec = await store.get(key, { type: "json" });
    if (!rec) return json({ error: "not_found" }, 404);
    return json(rec);
  }

  if (req.method === "POST") {
    let body;
    try { body = await req.json(); } catch { return json({ error: "bad_body" }, 400); }

    const { key, v, state } = body || {};
    if (!KEY.test(key || "")) return json({ error: "bad_key" }, 400);
    if (typeof v !== "number" || !state || typeof state !== "object") {
      return json({ error: "bad_body" }, 400);
    }
    if (JSON.stringify(state).length > MAX_BYTES) return json({ error: "too_big" }, 413);

    const cur = await store.get(key, { type: "json" });

    // Creating a room: v === 0 and nothing there yet.
    if (!cur && v !== 0) return json({ error: "not_found" }, 404);
    if (cur && cur.v !== v) return json({ conflict: true, v: cur.v, state: cur.state }, 409);

    const next = { v: (cur ? cur.v : 0) + 1, state, at: Date.now() };
    await store.setJSON(key, next);
    return json({ v: next.v });
  }

  return json({ error: "method_not_allowed" }, 405);
};

export const config = { path: "/api/room" };
