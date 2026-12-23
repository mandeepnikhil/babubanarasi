/* ===========================================================
   BABU BANARASI · PRIVATE VISITOR DASHBOARD (/dashboard)
   Reads site_dashboard() in Supabase, which only answers people
   listed in site_owners (supabase/migrations/0005 and 0006).
   Refreshes every 30 seconds while the tab is open.
   =========================================================== */
(function () {
  const root = document.getElementById("db-root");
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const num = (n) => Number(n || 0).toLocaleString("en-IN");
  const many = (n, one, more) => `${num(n)} ${Number(n) === 1 ? one : more}`;
  const IST = "Asia/Kolkata";
  const clock = (d) => new Intl.DateTimeFormat("en-IN", { timeZone: IST, hour: "numeric", minute: "2-digit", hour12: true }).format(new Date(d));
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

  /* ---------- Dates ---------- */
  const DAY = 864e5, iso = (t) => new Date(t).toISOString().slice(0, 10), plus = (d, n) => iso(Date.parse(d) + n * DAY);
  const todayIST = () => iso(Date.now() + 5.5 * 36e5);
  const PRESETS = [["today", "Today"], ["yesterday", "Yesterday"], ["7", "Last 7 days"], ["30", "Last 30 days"], ["90", "Last 90 days"]];
  const isDate = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d || "") && !isNaN(Date.parse(d));
  let range = (() => {   // the choice stays in the address, so a reload or bookmark keeps it
    const q = new URLSearchParams(location.search), p = q.get("range"), f = q.get("from"), t = q.get("to");
    if (isDate(f) && isDate(t) && f <= t) return { key: "custom", from: f, to: t };
    return { key: PRESETS.some(([k]) => k === p) ? p : "30" };
  })();
  const dates = () => {  // worked out on every refresh, so "Today" moves on at midnight
    const t = todayIST();
    if (range.key === "custom") return range;
    if (range.key === "today") return { from: t, to: t };
    if (range.key === "yesterday") return { from: plus(t, -1), to: plus(t, -1) };
    return { from: plus(t, 1 - Number(range.key)), to: t };
  };
  const dayName = (d, year) => new Intl.DateTimeFormat("en-IN", { timeZone: "UTC", day: "numeric", month: "short", ...(year && { year: "numeric" }) }).format(new Date(d + "T00:00:00Z"));
  const spanName = (f, t) => {
    const y = f.slice(0, 4) !== t.slice(0, 4) || t.slice(0, 4) !== todayIST().slice(0, 4);
    return f === t ? dayName(f, y) : `${dayName(f, y)} to ${dayName(t, y)}`;
  };
  const hourName = (h) => `${h % 12 || 12} ${h < 12 ? "am" : "pm"}`;

  /* ---------- The page: drawn once, then each part is refilled ---------- */
  let editing = false;   // don't overwrite dates someone is still choosing
  const part = (id) => root.querySelector(`#db-${id}`);
  function shell() {
    root.innerHTML = `
      <header class="db-top">
        <h1>Visitors</h1>
        <p class="db-upd"><span id="db-when"></span> <button type="button" id="db-refresh">Refresh</button> <button type="button" id="db-out">Sign out</button></p>
      </header>
      <p class="db-warn" id="db-warn" role="status" hidden></p>
      <section class="db-card db-now" id="db-now"></section>
      <form class="db-filter" id="db-filter" aria-label="Choose dates" novalidate>
        <div class="db-presets">${PRESETS.map(([k, l]) => `<button type="button" data-range="${k}">${l}</button>`).join("")}</div>
        <div class="db-dates"><label>From <input type="date" name="from" /></label><label>To <input type="date" name="to" /></label><button type="submit" class="db-show">Show dates</button></div>
        <p class="db-err" id="db-err" role="alert" hidden></p>
      </form>
      <div class="db-grid" id="db-period">
        <section class="db-card db-wide" id="db-totals"></section>
        <section class="db-card db-wide" id="db-chart"></section>
        <section class="db-card" id="db-pages"></section>
        <section class="db-card" id="db-sources"></section>
      </div>
      <section class="db-card db-last" id="db-recent"></section>
      <p class="db-note">A visit is one browser tab, so one person can count more than once. Someone reading quietly for over 5 minutes drops out of "now". People who opt out or block tracking aren't counted. To leave yourself out, use "Don't count my visits" on the <a href="/policies">Policies page</a>, once on each device.</p>`;

    part("refresh").addEventListener("click", load);
    part("out").addEventListener("click", async () => { await window.BB_AUTH.signOut(); location.href = "/"; });
    const form = part("filter"), err = part("err");
    const choose = (r) => {
      range = r; editing = false; err.hidden = true;
      history.replaceState(null, "", "/dashboard?" + (r.key === "custom" ? `from=${r.from}&to=${r.to}` : `range=${r.key}`));
      paintFilter(); part("period").setAttribute("aria-busy", "true"); load();
    };
    form.addEventListener("input", () => { editing = true; });
    form.addEventListener("click", (e) => { const b = e.target.closest("[data-range]"); if (b) choose({ key: b.dataset.range }); });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const f = form.elements.from.value, t = form.elements.to.value;
      const wrong = !isDate(f) || !isDate(t) ? "Choose both dates." : f > t ? "The From date needs to be before the To date." : t > todayIST() ? "The To date can't be in the future." : plus(f, 730) < t ? "Choose two years or less." : "";
      if (wrong) { err.textContent = wrong; err.hidden = false; return; }
      choose({ key: "custom", from: f, to: t });
    });

    const chart = part("chart");
    const show = (e) => {
      const b = e.target.closest(".db-bar"), tip = chart.querySelector(".db-tip"), box = chart.querySelector(".db-chart");
      if (!tip) return;
      tip.hidden = !b; if (!b) return;
      tip.textContent = b.getAttribute("aria-label");
      const half = tip.offsetWidth / 2, x = b.offsetLeft + b.offsetWidth / 2;
      tip.style.left = `${Math.min(box.clientWidth - half, Math.max(half, x))}px`;
    };
    const hide = () => { const t = chart.querySelector(".db-tip"); if (t) t.hidden = true; };
    ["pointerover", "focusin", "click"].forEach((n) => chart.addEventListener(n, show));
    ["pointerleave", "focusout"].forEach((n) => chart.addEventListener(n, hide));
    paintFilter();
  }

  function paintFilter() {
    const form = part("filter"), d = dates(), t = todayIST();
    form.querySelectorAll("[data-range]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.range === range.key)));
    for (const k of ["from", "to"]) { const i = form.elements[k]; i.max = t; if (!editing) i.value = d[k]; }
  }

  function paint(d) {
    const one = d.from === d.to, n = d.days.length, span = spanName(d.from, d.to);
    part("when").textContent = `Updated ${clock(d.at)}`;
    part("warn").hidden = true;
    part("period").removeAttribute("aria-busy");
    part("now").innerHTML = `
      <div><h2>On the site now</h2><p class="db-sub">Active in the last 5 minutes</p><p class="db-big">${num(d.now_people)}</p>
      <p class="db-sub">${many(d.half_hour_people, "person", "people")} in the last 30 minutes</p></div>
      ${d.now_pages.length ? `<table><thead><tr><th scope="col">Page</th><th scope="col">People</th></tr></thead><tbody>${d.now_pages.map((p) => `<tr><td>${esc(pageName(p.page))}</td><td>${num(p.people)}</td></tr>`).join("")}</tbody></table>` : `<p class="db-sub">Nobody is active right now.</p>`}`;

    // Compare only when counting had begun for all of the earlier days
    const earlier = d.first_day && plus(d.from, -n) >= d.first_day;
    const versus = one ? (d.to === d.today_date ? "Yesterday" : "Day before") : `${n} days before`;
    const tile = (label, key) => `<div><dt>${label}</dt><dd>${num(d.totals[key])}</dd>${earlier ? `<small>${versus}: ${num(d.before[key])}</small>` : ""}</div>`;
    part("totals").innerHTML = `<h2>${span}</h2>
      <p class="db-sub">${d.first_day && d.from < d.first_day ? `Counting began on ${dayName(d.first_day, true)}, so earlier days show 0.` : d.to === d.today_date ? "Up to now, India time" : "India time"}</p>
      <dl class="db-tiles">${tile("Visits", "visits")}${tile("Pages opened", "page_views")}${tile("Sarees viewed", "saree_views")}${tile("Added to bag", "bag_adds")}${tile("Orders", "orders")}${tile("WhatsApp taps", "whatsapp_taps")}${tile("Forms sent", "forms")}</dl>`;

    // One day by the hour, up to three months by the day, longer by the week
    let bars, title;
    if (one) { title = "Visits each hour"; bars = d.days[0].day < d.detail_from ? null : d.hours.map((v, h) => [`${hourName(h)} to ${hourName((h + 1) % 24)}`, v, hourName(h)]); }
    else if (n <= 92) { title = "Visits each day"; bars = d.days.map((x) => [dayName(x.day), x.visits, dayName(x.day)]); }
    else {
      title = "Visits each week"; bars = [];
      for (let i = 0; i < n; i += 7) { const w = d.days.slice(i, i + 7); bars.push([spanName(w[0].day, w[w.length - 1].day), w.reduce((s, x) => s + x.visits, 0), dayName(w[0].day, n > 365)]); }
    }
    const card = part("chart");
    // Don't redraw the chart under someone reading it with a keyboard
    if (!(card.dataset.span === span && card.contains(document.activeElement) && document.activeElement.matches(".db-bar, summary"))) {
      const open = card.querySelector("details")?.open;
      const top = bars ? Math.max(...bars.map((x) => x[1])) : 0;
      const tips = bars && [bars[0], bars[Math.floor((bars.length - 1) / 2)], bars[bars.length - 1]].slice(0, bars.length > 2 ? 3 : bars.length).map((x) => x[2]);
      if (bars && bars.length === 2) tips[1] = bars[1][2];
      card.dataset.span = span;
      card.innerHTML = `<h2>${title}</h2><p class="db-sub">${bars ? span : "Hour by hour detail is kept for 90 days, so it isn't available for this day."}</p>
        ${bars ? `<div class="db-chart">
          <span class="db-max">${top ? num(top) : "No visits on these dates"}</span>
          <div class="db-bars${bars.length > 45 ? " db-many" : ""}">${bars.map(([l, v]) => `<button type="button" class="db-bar" aria-label="${l}: ${many(v, "visit", "visits")}">${v ? `<i style="height:${(100 * v) / top}%"></i>` : ""}</button>`).join("")}</div>
          <div class="db-axis">${tips.map((t) => `<span>${t}</span>`).join("")}</div>
          <span class="db-tip" hidden></span>
        </div>` : ""}
        ${one ? "" : `<details ${open ? "open" : ""}><summary>See the numbers as a table</summary><div class="db-scroll"><table>
          <thead><tr><th scope="col">Day</th><th scope="col">Visits</th><th scope="col">Pages</th><th scope="col">WhatsApp</th><th scope="col">Forms</th><th scope="col">Orders</th></tr></thead>
          <tbody>${[...d.days].reverse().map((x) => `<tr><th scope="row">${dayName(x.day, n > 365)}</th><td>${num(x.visits)}</td><td>${num(x.page_views)}</td><td>${num(x.whatsapp_taps)}</td><td>${num(x.forms)}</td><td>${num(x.orders)}</td></tr>`).join("")}</tbody></table></div></details>`}`;
    }

    const kept = d.from < d.detail_from ? (d.to < d.detail_from ? "Page and source detail is kept for 90 days, so there's none for these dates." : `Detail is kept for 90 days, so this starts on ${dayName(d.detail_from)}.`) : `Visits, ${span}`;
    part("pages").innerHTML = `<h2>Most visited pages</h2><p class="db-sub">${kept}</p>${d.to < d.detail_from ? "" : rank(d.pages, (r) => pageName(r.page), "No visits on these dates.")}`;
    part("sources").innerHTML = `<h2>Where people came from</h2><p class="db-sub">${kept}</p>${d.to < d.detail_from ? "" : rank(d.sources, (r) => SOURCES[r.source] || r.source, "No visits on these dates.")}`;
    part("recent").innerHTML = `<h2>Latest activity</h2><p class="db-sub">The last 12 things people did in the past day, whatever dates you choose</p>
      ${d.recent.length ? `<ol class="db-feed">${d.recent.map((e) => `<li><time datetime="${esc(e.at)}">${clock(e.at)}</time><span>${esc((DID[e.name] || (() => e.name))(e))}</span><em>${esc(e.device)}</em></li>`).join("")}</ol>` : `<p class="db-sub">Nothing in the past day.</p>`}`;
    paintFilter();
  }

  let client, latest = 0, shown = false, stopped = false;
  async function load() {
    if (stopped) return;
    const turn = ++latest, { from, to } = dates();
    try {
      const { data, error } = await client.rpc("site_dashboard", { p_from: from, p_to: to });
      if (turn !== latest) return;   // newer dates were chosen while this was on its way
      if (error) throw error;
      if (!data?.allowed) {
        stopped = true;
        return message("This page is private", "You're signed in, but this account isn't on the owner's list.", `<a class="btn btn-maroon" href="/">Back to the site</a>`);
      }
      if (!shown) { shell(); shown = true; }
      paint(data);
    } catch (e) {
      if (turn !== latest) return;
      if (e?.code === "PGRST202") { stopped = true; return message("Not set up yet", "Run supabase/migrations/0006_dashboard_dates.sql in Supabase once, then reload this page."); }
      const text = "Couldn't get the latest numbers. Trying again in 30 seconds.";
      if (shown) { part("warn").textContent = text; part("warn").hidden = false; part("period").removeAttribute("aria-busy"); } else message("Couldn't load the numbers", text);
    }
  }

  window.BB_AUTH.ready.then((st) => {
    if (!st.configured) return message("Sign-in isn't available", "Please reload the page in a moment.");
    if (!st.user) return location.replace("/login?next=" + encodeURIComponent("dashboard" + location.search));
    client = st.client;
    load();
    setInterval(() => { if (!document.hidden) load(); }, 30000);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) load(); });
  });
})();
