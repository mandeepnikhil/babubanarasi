/* ===========================================================
   BABU BANARASI · VISIT COUNTING (our own Supabase, no cookies)
   Sends anonymous events to the site_event function. Needs
   supabase/migrations/0004_visits.sql. Read the numbers in
   Supabase → Table Editor → report_daily, report_funnel and so on.

   - A random number per browser tab joins the steps of one visit.
     It is forgotten when the tab closes.
   - Never on the sign-in and account pages, and not for anyone who
     opted out (Policies → Privacy) or whose browser asks not to be tracked.
   - Only counts on babubanarasi.com. To try it on localhost, run
     sessionStorage.setItem("bb-count-test", "1") in the console and reload.
   =========================================================== */
(function () {
  const cfg = window.BB_CONFIG || {};
  const read = (s, k) => { try { return s().getItem(k); } catch (e) { return null; } };
  const local = () => localStorage, tab = () => sessionStorage;
  const OFF = "bb-no-count";

  /* The opt-out button on the Policies page */
  const btn = document.querySelector("[data-count-toggle]");
  if (btn) {
    const paint = () => { btn.textContent = read(local, OFF) ? "Not counted. Count my visits again" : "Don't count my visits"; };
    btn.hidden = false;
    paint();
    btn.addEventListener("click", () => {
      try { read(local, OFF) ? localStorage.removeItem(OFF) : localStorage.setItem(OFF, "1"); } catch (e) {}
      paint();
    });
  }

  const live = /^(www\.)?babubanarasi\.com$/.test(location.hostname) || read(tab, "bb-count-test");
  if (!live || !cfg.SUPABASE_URL || !cfg.SUPABASE_ANON_KEY || navigator.webdriver) return;
  if (navigator.globalPrivacyControl || navigator.doNotTrack === "1") return;

  const page = location.pathname.replace(/\.html$/, "").replace(/^\/index$/, "/").toLowerCase();
  const device = innerWidth < 768 ? "phone" : innerWidth < 1100 && navigator.maxTouchPoints > 1 ? "tablet" : "computer";

  const newId = () => {
    const b = crypto.getRandomValues(new Uint8Array(16));
    b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
    return [...b].map((x, i) => ([4, 6, 8, 10].includes(i) ? "-" : "") + x.toString(16).padStart(2, "0")).join("");
  };
  let visit = read(tab, "bb-visit");
  const landed = !visit;
  if (landed) { visit = newId(); try { sessionStorage.setItem("bb-visit", visit); } catch (e) {} }

  function send(name, detail, extra) {
    if (read(local, OFF)) return;
    fetch(`${cfg.SUPABASE_URL}/rest/v1/rpc/site_event`, {
      method: "POST", keepalive: true,
      headers: { "Content-Type": "application/json", apikey: cfg.SUPABASE_ANON_KEY },
      body: JSON.stringify({ p_visit: visit, p_name: name, p_page: page, p_detail: detail ? String(detail).slice(0, 80) : null, p_device: device, ...extra }),
    }).catch(() => {});
  }
  const sent = new Set();
  const once = (name, detail) => { const k = `${name}|${detail || ""}`; if (!sent.has(k)) { sent.add(k); send(name, detail); } };

  /* ---------- Landed: where this visit came from ---------- */
  function source() {
    const q = new URLSearchParams(location.search), tag = (k) => (q.get(k) || "").toLowerCase().replace(/[^a-z0-9 _.-]/g, "").slice(0, 60);
    const campaign = tag("utm_campaign") || null;
    if (tag("utm_source")) return { p_source: tag("utm_source"), p_campaign: campaign };
    if (q.has("gclid")) return { p_source: "google ads", p_campaign: campaign };
    let host = "";
    try { host = new URL(document.referrer).hostname.replace(/^www\./, ""); } catch (e) {}
    const known = [[/instagram/, "instagram"], [/facebook|^fb\./, "facebook"], [/whatsapp|^wa\.me$/, "whatsapp"], [/youtube|youtu\.be/, "youtube"],
      [/^t\.co$|twitter|^x\.com$/, "x"], [/google/, "google"], [/bing\.com$/, "bing"], [/babubanarasi\.com$/, "our own site"]];
    const hit = known.find(([re]) => re.test(host));
    return { p_source: hit ? hit[1] : host || (q.has("fbclid") ? "facebook or instagram" : "direct"), p_campaign: campaign };
  }
  if (landed) send("land", null, source());
  send("page");

  /* ---------- Interacted ---------- */
  // Everything the other scripts already report through BB_TRACK
  const before = window.BB_TRACK;
  window.BB_TRACK = (name, d = {}) => {
    if (name === "ViewContent") once("product", d.name);
    else if (name === "AddToCart") send("bag", d.name);
    else if (name === "InitiateCheckout") once("checkout");
    else if (name === "Purchase") once("order", "Paid online");
    else if (name === "Lead") d.orderId ? once("order", "Sent on WhatsApp") : send("lead", d.name);
    before?.(name, d);
  };

  document.addEventListener("click", (e) => {
    const t = e.target;
    if (t.closest?.('a[href^="https://wa.me/"]')) send("whatsapp");
    if (t.closest?.("#near-go")) once("near", "My location");
    if (t.closest?.(".near-start button, [data-from]")) once("near", "Chose a place");
    else if (t.closest?.("#plan button")) once("plan");
  }, true);
  document.querySelector("#near-pick")?.addEventListener("change", (e) => { if (e.target.value) once("near", "Chose a place"); });

  // What people search for, once they pick something, press Enter or leave. Skips anything like an email or phone number.
  const box = document.querySelector("#ss-q");
  if (box) {
    const flush = () => {
      const w = box.value.trim().toLowerCase().replace(/\s+/g, " ").slice(0, 40);
      if (w.length < 3 || /@|\d{5}|\d[\d\s-]{6}/.test(w)) return;
      once("search", w + (document.querySelector("#ss-results li") ? "" : " (nothing found)"));
    };
    box.form?.addEventListener("submit", flush, true);
    box.addEventListener("change", flush);
    document.querySelector("#ss-results")?.addEventListener("click", flush, true);
    addEventListener("pagehide", flush);
  }
})();
