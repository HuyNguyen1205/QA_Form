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

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const p = url.pathname;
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
