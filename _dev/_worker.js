// Cloudflare Pages (advanced mode): giu nguyen duoi .html tren link.
// Mac dinh Pages tu chuyen /x.html -> /x va /x/index.html -> /x/ (308). File nay:
//  - /.../ten.html      -> tra thang noi dung file, link van giu .html
//  - /portal, /portal/  -> chuyen sang /portal/index.html de link luon hien .html
// Duoc _dev/build.py chep vao site/_worker.js.
const EXTRA = { "Cache-Control": "no-cache", "X-Robots-Tag": "noindex" };

function withHeaders(res) {
  const r = new Response(res.body, res);
  for (const [k, v] of Object.entries(EXTRA)) r.headers.set(k, v);
  return r;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const p = url.pathname;

    if (p === "/portal" || p === "/portal/") {
      url.pathname = "/portal/index.html";
      return Response.redirect(url.toString(), 302);
    }

    if (p.toLowerCase().endsWith(".html")) {
      const pretty = new URL(url);
      pretty.pathname = p.endsWith("/index.html") ? p.slice(0, -"index.html".length) : p.slice(0, -".html".length);
      const res = await env.ASSETS.fetch(new Request(pretty.toString(), { method: request.method, headers: request.headers, redirect: "manual" }));
      if (res.status === 200 || res.status === 304) return withHeaders(res);
    }

    return withHeaders(await env.ASSETS.fetch(request));
  }
};
