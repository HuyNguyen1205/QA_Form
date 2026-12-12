/* Trang phong ban (ban HTML tinh, mo phong trang /qa/ cua portal.ild.com).
   TABS = danh sach tab mac dinh (moi nguoi deu thay). Tab them trong "Quan ly tab" luu localStorage cua trinh duyet. */
"use strict";
const TABS = [
  { id: "qa_form", name: "QA Form", src: "apps/qa-form/index.html" },
  { id: "mau_luu", name: "Quản lý mẫu lưu", src: "apps/mau-luu/index.html" }
];
const LS = "qa-portal-html:tabs";

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const own = () => { try { return JSON.parse(localStorage.getItem(LS)) || []; } catch (e) { return []; } };
const saveOwn = list => { try { localStorage.setItem(LS, JSON.stringify(list)); } catch (e) { /* bo qua */ } };
const all = () => TABS.map(t => Object.assign({ fixed: true }, t)).concat(own());

function srcOf(t) { return /^https?:\/\//i.test(t.src) ? t.src : t.src; }

function renderTabs() {
  const list = all(), box = $("tabs");
  box.innerHTML = "";
  list.forEach(t => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "tab"; b.setAttribute("role", "tab"); b.dataset.id = t.id; b.textContent = t.name;
    b.onclick = () => { location.hash = t.id; };
    box.appendChild(b);
  });
  return list;
}

function show() {
  const list = all(), want = decodeURIComponent(location.hash.slice(1));
  const frame = $("appFrame"), note = $("deptNote"), panel = $("permPanel");
  const managing = want === "__tabs";
  panel.hidden = !managing; $("btnManage").setAttribute("aria-expanded", String(managing));
  const t = managing ? null : (list.find(x => x.id === want) || list[0]);
  document.querySelectorAll("#tabs .tab").forEach(b => {
    const on = !!t && b.dataset.id === t.id;
    b.classList.toggle("active", on); b.setAttribute("aria-selected", String(on)); b.tabIndex = on ? 0 : -1;
  });
  if (managing) { frame.hidden = true; note.hidden = true; renderApps(); return; }
  if (!t) { frame.hidden = true; note.hidden = false; note.textContent = "Chưa có tab nào. Bấm “Quản lý tab” để thêm."; return; }
  note.hidden = true; frame.hidden = false;
  let src = srcOf(t);
  if (t.id === "qa_form" && pendingKq) { src = src.replace(/#.*$/, "") + "#/kq?" + pendingKq; pendingKq = null; }
  if (frame.dataset.src !== src) { frame.dataset.src = src; frame.src = src; }
  frame.title = t.name;
  document.title = t.name + " — Phòng QA — iLD Coffee Vietnam";
  if (location.hash.slice(1) !== t.id) history.replaceState(null, "", "#" + t.id);
}

/* Nut "Nhap KQ" cua tab Quan ly mau luu: app gui { type: "qaf-open", query } -> chuyen sang tab QA Form,
   mo #/kq?<query> (QA Form chon san nhom Lab va dien san lo vao phieu moi). */
let pendingKq = null;
window.addEventListener("message", e => {
  const d = e.data;
  if (!d || d.type !== "qaf-open" || typeof d.query !== "string" || e.source !== $("appFrame").contentWindow) return;
  if (!all().some(t => t.id === "qa_form")) return;
  try { e.source.postMessage({ type: "qaf-open-ok" }, e.origin === "null" ? "*" : e.origin); } catch (x) { /* bo qua */ }
  pendingKq = d.query;
  if (location.hash === "#qa_form") show(); else location.hash = "qa_form";
});

function renderApps() {
  const tb = $("appsTable").tBodies[0];
  tb.innerHTML = all().map(t => "<tr><td><b>" + esc(t.name) + "</b><br><small>#" + esc(t.id) + "</small></td><td><code>" + esc(t.src) + "</code></td><td>" +
    (t.fixed ? "Mặc định (portal.js)" : "Trình duyệt này") + "</td><td>" +
    (t.fixed ? "" : '<button type="button" class="btn btn-ghost btn-sm" data-del="' + esc(t.id) + '">Xoá</button>') + "</td></tr>").join("");
  tb.querySelectorAll("[data-del]").forEach(b => b.onclick = () => {
    saveOwn(own().filter(x => x.id !== b.dataset.del)); renderTabs(); renderApps(); msg("Đã xoá tab.");
  });
}
function msg(s) { $("appsMsg").textContent = s; }

document.addEventListener("DOMContentLoaded", () => {
  renderTabs();
  $("btnManage").onclick = () => { location.hash = location.hash === "#__tabs" ? (all()[0] || {}).id || "" : "__tabs"; };
  $("brandLink").onclick = e => { e.preventDefault(); location.hash = (all()[0] || {}).id || ""; };
  $("tabs").addEventListener("keydown", e => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const bs = [...document.querySelectorAll("#tabs .tab")], i = bs.indexOf(document.activeElement);
    if (i < 0) return;
    const n = bs[(i + (e.key === "ArrowRight" ? 1 : -1) + bs.length) % bs.length]; n.focus(); n.click();
  });
  $("formApp").onsubmit = e => {
    e.preventDefault();
    const raw = $("apSlug").value.trim(), name = $("apName").value.trim();
    const url = /^https?:\/\//i.test(raw);
    if (!url && !/^[a-z0-9][a-z0-9_-]{0,39}$/i.test(raw)) { msg("Thư mục chỉ gồm chữ, số, - và _ (hoặc nhập địa chỉ https://…)."); return; }
    const id = (url ? "web_" : "") + (url ? raw.replace(/^https?:\/\//i, "").replace(/[^a-z0-9]+/gi, "_").slice(0, 30) : raw).toLowerCase();
    if (all().some(t => t.id === id)) { msg("Đã có tab #" + id + "."); return; }
    const list = own(); list.push({ id, name, src: url ? raw : "apps/" + raw + "/index.html" }); saveOwn(list);
    $("apSlug").value = ""; $("apName").value = ""; renderTabs(); renderApps(); msg("Đã thêm tab " + name + ".");
  };
  window.addEventListener("hashchange", show);
  show();
});
