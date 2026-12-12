// Cloudflare Pages (advanced mode): moi trang deu giu duoi .html tren link.
// Mac dinh Pages tu chuyen /x.html -> /x va /x/index.html -> /x/ (308). File nay lam nguoc lai:
//  - /.../ten.html, /.../index.html -> tra thang noi dung file, link giu .html
//  - /, /portal/ (thu muc)          -> chuyen sang .../index.html
//  - /portal, /ten (khong duoi)      -> chuyen sang /portal/index.html, /ten.html
// Duoc _dev/build.py chep vao site/_worker.js. Ban tuong tu: fgs-mau-luu/functions/_middleware.js
const EXTRA = { "Cache-Control": "no-cache", "X-Robots-Tag": "noindex" };

function withHeaders(res) {
  const r = new Response(res.body, res);
  for (const [k, v] of Object.entries(EXTRA)) r.headers.set(k, v);
  return r;
}

function go(url, path) {
  const u = new URL(url);
  u.pathname = path;
  return Response.redirect(u.toString(), 302);
}

/* ---------- Luu phieu QA Form online (Cloudflare D1, binding QAF_DB) ----------
   Moi phieu la 1 dong: id, ver (so tang dan toan bang, de tai phan thay doi), body (JSON phieu).
   GET  /api/qaf/subs?since=N  -> { rows:[{id,ver,body}], max }   cac phieu co ver > N
   POST /api/qaf/commit        <- { id, base, body }  base = ver dang co o may (0 = phieu moi)
                               -> { ok, id, ver } hoac 409 { error:"conflict" } neu nguoi khac vua sua
   Logic phieu (lap, gui, duyet...) chay o trinh duyet (_dev/mock.js); may chu chi luu. */
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" } });
let schemaReady = false;
async function qafApi(request, env, path) {
  const db = env.QAF_DB;
  if (!db) return J({ error: "no-db", message: "Chưa gắn D1 (QAF_DB) cho project qa-form" }, 503);
  if (!schemaReady) {
    await db.batch([
      db.prepare("CREATE TABLE IF NOT EXISTS subs (id INTEGER PRIMARY KEY, ver INTEGER NOT NULL, body TEXT NOT NULL)"),
      db.prepare("CREATE INDEX IF NOT EXISTS subs_ver ON subs(ver)")
    ]);
    schemaReady = true;
  }
  if (path === "/api/qaf/subs" && request.method === "GET") {
    const since = Number(new URL(request.url).searchParams.get("since")) || 0;
    const { results } = await db.prepare("SELECT id, ver, body FROM subs WHERE ver > ? ORDER BY ver").bind(since).all();
    const m = await db.prepare("SELECT COALESCE(MAX(ver),0) AS m FROM subs").first();
    return J({ rows: results, max: m.m });
  }
  if (path === "/api/qaf/commit" && request.method === "POST") {
    let b;
    try { b = await request.json(); } catch (e) { return J({ error: "JSON không hợp lệ" }, 400); }
    const id = Number(b && b.id), base = Number(b && b.base) || 0, body = b && b.body;
    if (!Number.isInteger(id) || id < 1 || typeof body !== "string" || body.length > 900000) return J({ error: "Dữ liệu phiếu không hợp lệ" }, 400);
    const NEXT = "(SELECT COALESCE(MAX(ver),0)+1 FROM subs)";
    let r;
    try {
      r = base === 0
        ? await db.prepare(`INSERT INTO subs (id, ver, body) VALUES (?, ${NEXT}, ?)`).bind(id, body).run()
        : await db.prepare(`UPDATE subs SET body = ?, ver = ${NEXT} WHERE id = ? AND ver = ?`).bind(body, id, base).run();
    } catch (e) {
      if (/UNIQUE|PRIMARY/i.test(String(e && e.message))) return J({ error: "conflict" }, 409);
      throw e;
    }
    if (!r.meta || !r.meta.changes) return J({ error: "conflict" }, 409);
    const row = await db.prepare("SELECT ver FROM subs WHERE id = ?").bind(id).first();
    return J({ ok: true, id, ver: row.ver });
  }
  return J({ error: "not found" }, 404);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const p = url.pathname;

    if (p.startsWith("/api/qaf/")) {
      try { return await qafApi(request, env, p); } catch (e) { return J({ error: "Lỗi máy chủ: " + (e && e.message || e) }, 500); }
    }
    const asset = (path) => {
      const u = new URL(url);
      u.pathname = path;
      return env.ASSETS.fetch(new Request(u.toString(), { method: request.method, headers: request.headers, redirect: "manual" }));
    };

    // Link co .html -> lay noi dung tu duong dan "dep" ma Pages dang phuc vu
    if (p.toLowerCase().endsWith(".html")) {
      const pretty = p.endsWith("/index.html") ? p.slice(0, -"index.html".length) : p.slice(0, -".html".length);
      const res = await asset(pretty);
      if (res.status === 200 || res.status === 304) return withHeaders(res);
      return withHeaders(await env.ASSETS.fetch(request));
    }

    // Thu muc -> .../index.html
    if (p.endsWith("/")) {
      const res = await asset(p);
      if (res.status === 200 || res.status === 304) return go(url, p + "index.html");
      return withHeaders(res);
    }

    // Duong dan khong co duoi (vd /portal, /ten) -> them .html
    const last = p.slice(p.lastIndexOf("/") + 1);
    if (!last.includes(".")) {
      const res = await asset(p);
      const loc = res.headers.get("location") || "";
      if (res.status >= 300 && res.status < 400 && new URL(loc, url).pathname === p + "/") return go(url, p + "/index.html");
      if (res.status === 200 && (res.headers.get("content-type") || "").includes("text/html")) return go(url, p + ".html");
      return withHeaders(res);
    }

    return withHeaders(await env.ASSETS.fetch(request));
  }
};
