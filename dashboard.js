/* ===========================================================
   BABU BANARASI · PRIVATE VISITOR DASHBOARD (/dashboard)
   Reads site_dashboard() in Supabase, which only answers people
   listed in site_owners (supabase/migrations/0005_dashboard.sql).
   Refreshes every 30 seconds while the tab is open.
   =========================================================== */
(function () {
  const root = document.getElementById("db-root");
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const num = (n) => Number(n || 0).toLocaleString("en-IN");
  const many = (n, one, more) => `${num(n)} ${Number(n) === 1 ? one : more}`;
  const IST = "Asia/Kolkata";
  const clock = (d) => new Intl.DateTimeFormat("en-IN", { timeZone: IST, hour: "numeric", minute: "2-digit", hour12: true }).format(new Date(d));
  const dayName = (d) => new Intl.DateTimeFormat("en-IN", { timeZone: "UTC", day: "numeric", month: "short" }).format(new Date(d + "T00:00:00Z"));
  const pageName = (p) => (p === "/" ? "Home" : p);
  const SOURCES = { direct: "Typed the address or unknown" };
  const DID = {
    page: (e) => `Opened ${pageName(e.page)}`, product: (e) => `Looked at a saree: ${e.detail || "unknown"}`, bag: (e) => `Added to bag: ${e.detail || "a saree"}`,
    checkout: () => "Started checkout", order: (e) => `Placed an order (${e.detail || "unknown"})`, lead: (e) => `Sent a form: ${e.detail || pageName(e.page)}`,
    whatsapp: (e) => `Tapped WhatsApp on ${pageName(e.page)}`, search: (e) => `Searched: ${e.detail || ""}`, plan: () => "Used the trip planner", near: () => "Used Where to next",
  };

  const message = (title, text, extra = "") => { root.innerHTML = `<div class="db-msg"><h1>${esc(title)}</h1><p>${esc(text)}</p>${extra}</div>`; };
  const rank = (rows, label, none) => {
    if (!rows.length) return `<p class="db-sub">${none}</p>`;
    const top = Math.max(...rows.map((r) => r.visits));
    return `<ol class="db-rank">${rows.map((r) => `<li><div><span>${esc(label(r))}</span><b>${num(r.visits)}</b></div><i style="width:${(100 * r.visits) / top}%"></i></li>`).join("")}</ol>`;
  };

  function paint(d) {
    const days = d.days, today = days[days.length - 1], yest = days[days.length - 2];
    const top = Math.max(...days.map((x) => x.visits)), total = days.reduce((s, x) => s + x.visits, 0);
    const tile = (label, key) => `<div><dt>${label}</dt><dd>${num(today[key])}</dd><small>Yesterday ${num(yest[key])}</small></div>`;
    const wasOpen = root.querySelector("details")?.open;
    root.innerHTML = `
      <header class="db-top">
        <h1>Visitors</h1>
        <p class="db-upd"><span id="db-when">Updated ${clock(d.at)}</span> <button type="button" id="db-refresh">Refresh</button> <button type="button" class="db-out" id="db-out">Sign out</button></p>
      </header>
      <p class="db-warn" id="db-warn" role="status" hidden></p>
      <div class="db-grid">
        <section class="db-card db-now">
          <h2>On the site now</h2>
          <p class="db-sub">Active in the last 5 minutes</p>
          <p class="db-big">${num(d.now_people)}</p>
          <p class="db-sub">${many(d.half_hour_people, "person", "people")} in the last 30 minutes</p>
          ${d.now_pages.length ? `<table><thead><tr><th scope="col">Page</th><th scope="col">People</th></tr></thead><tbody>${d.now_pages.map((p) => `<tr><td>${esc(pageName(p.page))}</td><td>${num(p.people)}</td></tr>`).join("")}</tbody></table>` : ""}
        </section>
        <section class="db-card db-today">
          <h2>Today so far</h2>
          <p class="db-sub">Since midnight, India time</p>
          <dl class="db-tiles">${tile("Visits", "visits")}${tile("Pages opened", "page_views")}${tile("Sarees viewed", "saree_views")}${tile("Added to bag", "bag_adds")}${tile("WhatsApp taps", "whatsapp_taps")}${tile("Forms sent", "forms")}</dl>
        </section>
        <section class="db-card db-wide">
          <h2>Visits each day</h2>
          <p class="db-sub">${many(total, "visit", "visits")} in the last 30 days</p>
          <div class="db-chart">
            <span class="db-max">${top ? num(top) : ""}</span>
            <div class="db-bars">${days.map((x) => `<button type="button" class="db-bar" data-tip="${dayName(x.day)}: ${many(x.visits, "visit", "visits")}" aria-label="${dayName(x.day)}: ${many(x.visits, "visit", "visits")}">${x.visits ? `<i style="height:${(100 * x.visits) / top}%"></i>` : ""}</button>`).join("")}</div>
            <div class="db-axis"><span>${dayName(days[0].day)}</span><span>${dayName(days[14].day)}</span><span>Today</span></div>
            <span class="db-tip" hidden></span>
          </div>
          <details ${wasOpen ? "open" : ""}><summary>See the numbers as a table</summary><div class="db-scroll"><table>
            <thead><tr><th scope="col">Day</th><th scope="col">Visits</th><th scope="col">Pages</th><th scope="col">WhatsApp</th><th scope="col">Forms</th><th scope="col">Orders</th></tr></thead>
            <tbody>${[...days].reverse().map((x) => `<tr><th scope="row">${dayName(x.day)}</th><td>${num(x.visits)}</td><td>${num(x.page_views)}</td><td>${num(x.whatsapp_taps)}</td><td>${num(x.forms)}</td><td>${num(x.orders)}</td></tr>`).join("")}</tbody></table></div></details>
        </section>
        <section class="db-card"><h2>Most visited pages</h2><p class="db-sub">Visits, last 30 days</p>${rank(d.pages, (r) => pageName(r.page), "No visits yet.")}</section>
        <section class="db-card"><h2>Where people came from</h2><p class="db-sub">Visits, last 30 days</p>${rank(d.sources, (r) => SOURCES[r.source] || r.source, "No visits yet.")}</section>
        <section class="db-card db-wide"><h2>Latest activity</h2><p class="db-sub">The last 12 things people did in the past day</p>
          ${d.recent.length ? `<ol class="db-feed">${d.recent.map((e) => `<li><time datetime="${esc(e.at)}">${clock(e.at)}</time><span>${esc((DID[e.name] || (() => e.name))(e))}</span><em>${esc(e.device)}</em></li>`).join("")}</ol>` : `<p class="db-sub">Nothing in the past day.</p>`}
        </section>
      </div>
      <p class="db-note">A visit is one browser tab, so one person can count more than once. Someone reading quietly for over 5 minutes drops out of "now". People who opt out or block tracking aren't counted. To leave yourself out, use "Don't count my visits" on the <a href="/policies">Policies page</a>, once on each device.</p>`;

    root.querySelector("#db-refresh").addEventListener("click", load);
    root.querySelector("#db-out").addEventListener("click", async () => { await window.BB_AUTH.signOut(); location.href = "/"; });
    const chart = root.querySelector(".db-chart"), tip = root.querySelector(".db-tip");
    const show = (e) => {
      const b = e.target.closest(".db-bar");
      tip.hidden = !b; if (!b) return;
      tip.textContent = b.dataset.tip;
      const half = tip.offsetWidth / 2, x = b.offsetLeft + b.offsetWidth / 2;
      tip.style.left = `${Math.min(chart.clientWidth - half, Math.max(half, x))}px`;
    };
    chart.addEventListener("pointerover", show); chart.addEventListener("focusin", show); chart.addEventListener("click", show);
    chart.addEventListener("pointerleave", () => { tip.hidden = true; }); chart.addEventListener("focusout", () => { tip.hidden = true; });
  }

  let client, busy = false, shown = false, stopped = false;
  async function load() {
    if (busy || stopped) return;
    busy = true;
    try {
      const { data, error } = await client.rpc("site_dashboard");
      if (error) throw error;
      if (!data?.allowed) {
        stopped = true;
        return message("This page is private", "You're signed in, but this account isn't on the owner's list.", `<a class="btn btn-maroon" href="/">Back to the site</a>`);
      }
      // Don't redraw under someone reading the chart or table with a keyboard
      if (shown && root.contains(document.activeElement) && document.activeElement.matches(".db-bar, summary")) return;
      const onRefresh = document.activeElement?.id === "db-refresh";
      paint(data); shown = true;
      if (onRefresh) root.querySelector("#db-refresh").focus();
    } catch (e) {
      if (e?.code === "PGRST202") { stopped = true; return message("Not set up yet", "Run supabase/migrations/0005_dashboard.sql in Supabase once, then reload this page."); }
      const text = "Couldn't get the latest numbers. Trying again in 30 seconds.";
      const warn = root.querySelector("#db-warn");
      if (warn) { warn.textContent = text; warn.hidden = false; } else message("Couldn't load the numbers", text);
    } finally { busy = false; }
  }

  window.BB_AUTH.ready.then((st) => {
    if (!st.configured) return message("Sign-in isn't available", "Please reload the page in a moment.");
    if (!st.user) return location.replace("/login?next=dashboard");
    client = st.client;
    load();
    setInterval(() => { if (!document.hidden) load(); }, 30000);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) load(); });
  });
})();
