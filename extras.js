/* ===========================================================
   BABU BANARASI · TODAY PAGE, EVENTS PAGE, REQUEST FORMS
   Each part runs only on pages that contain its container.
   Events come from Supabase → Table Editor → events (tick `published`).
   =========================================================== */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const wa = (text) => `https://wa.me/${SITE.WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
  const IST = "Asia/Kolkata";
  const day = (d, o = { weekday: "long", day: "numeric", month: "long" }) => new Intl.DateTimeFormat("en-IN", { timeZone: IST, ...o }).format(d);
  const { sunTimes, fmtTime, sky, month, MONTHS } = window.BB_NOW;

  /* ---------- The year in Banaras (months are when each usually falls) ---------- */
  const FESTIVALS = [
    ["Dhrupad Mela", [2, 3], "Nights of dhrupad by the river at Tulsi Ghat.", "dhrupad-mela"],
    ["Mahashivratri", [2, 3], "Shiva's own night, in Shiva's own city.", "mahashivratri"],
    ["Rangbhari Ekadashi & Holi", [3], "Colour, thandai and a city off its hinges.", "holi-rangbhari-ekadashi"],
    ["Sankat Mochan Sangeet Samaroh", [4], "Great musicians play through the night at the temple.", "sankat-mochan-sangeet-samaroh"],
    ["Buddha Purnima", [4, 5], "Monks and pilgrims gather at Sarnath.", "buddha-purnima"],
    ["Ganga Dussehra", [5, 6], "The day the Ganga is said to have come down to earth.", "ganga-dussehra"],
    ["Ramnagar Ramlila", [9, 10], "A month of open-air theatre across the river.", "ramnagar-ramlila"],
    ["Bharat Milap", [10], "The brothers' reunion, watched by thousands.", "bharat-milap"],
    ["Nag Nathaiya", [10, 11], "Krishna and the serpent, played out on the river at Tulsi Ghat.", "nag-nathaiya"],
    ["Dev Deepawali", [11], "The ghats lit with lamps, end to end.", "dev-deepawali"],
  ];
  const FOODS = [
    ["Malaiyo", [11, 12, 1, 2]], ["Choora matar", [11, 12, 1, 2]], ["Thandai", [3, 4, 5, 6]],
    ["Kulhad lassi", [4, 5, 6, 7, 8, 9]], ["Langda aam", [6, 7]],
  ];
  const away = (m) => (m - month + 12) % 12;
  const soonest = (f) => Math.min(...f[1].map(away));

  const festBox = $("#fest-next");
  if (festBox) {
    festBox.innerHTML = [...FESTIVALS].sort((a, b) => soonest(a) - soonest(b)).slice(0, 3).map((f) => {
      const n = soonest(f), when = n === 0 ? "This month" : `Usually ${f[1].map((m) => MONTHS[m - 1]).join(" or ")}`;
      return `<li><p>${when}</p><h3><a href="/experiences#${f[3]}">${esc(f[0])}</a></h3><p>${esc(f[2])}</p></li>`;
    }).join("");
  }

  /* ---------- Today in Banaras ---------- */
  const today = $("#today");
  if (today) {
    // Shift to Banaras's own date, so the hours after midnight belong to the right day
    const now = new Date(), local = new Date(now.getTime() + 19800000), sun = sunTimes(local);
    const min = (d, m) => fmtTime(new Date(d.getTime() + m * 60000));
    const put = (id, text) => { const el = document.getElementById(id); if (el) el.textContent = text; };
    put("td-date", day(now, { weekday: "long", day: "numeric", month: "long", year: "numeric" }));
    put("td-rise", fmtTime(sun.rise)); put("td-boat", min(sun.rise, -30));
    put("td-set", fmtTime(sun.set)); put("td-aarti", min(sun.set, -45));
    const f = FOODS.filter((x) => x[1].includes(month)).map((x) => x[0]);
    put("td-food", f.length ? f.join(", ") : "Kachori, chaat and paan, as always");
    put("td-river", month >= 7 && month <= 9
      ? "Monsoon months: the river runs high, some lower steps go under water, and boats can be stopped. Ask before you set out."
      : month === 12 || month === 1
        ? "Winter mornings can be foggy, and boats may start late. Dress warmly on the water."
        : "Boats usually run from before sunrise until after the aarti. Agree the price before you board.");

    const q = "latitude=25.3176&longitude=82.9739&timezone=Asia%2FKolkata";
    const get = (u) => fetch(u).then((r) => (r.ok ? r.json() : Promise.reject()));
    get(`https://api.open-meteo.com/v1/forecast?${q}&current=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&forecast_days=3`).then((d) => {
      const D = d.daily;
      put("td-now", `${Math.round(d.current.temperature_2m)}°C, ${sky(d.current.weather_code)}`);
      $("#td-days").innerHTML = D.time.map((t, i) => `<li><strong>${i === 0 ? "Today" : day(new Date(t + "T06:00:00+05:30"), { weekday: "long" })}</strong><span>${sky(D.weather_code[i])}</span><span>${Math.round(D.temperature_2m_min[i])}° to ${Math.round(D.temperature_2m_max[i])}°C</span><span>${D.precipitation_probability_max[i] ?? 0}% chance of rain</span></li>`).join("");
      const tips = [];
      if (D.temperature_2m_min[0] < 13) tips.push("a warm layer for dawn");
      if (D.temperature_2m_max[0] >= 34) tips.push("water, a hat, and a rest indoors at noon");
      if ((D.precipitation_probability_max[0] ?? 0) >= 40) tips.push("an umbrella, and shoes that grip wet steps");
      put("td-carry", tips.length ? `Carry ${tips.join("; ")}.` : "Slip-on shoes and a scarf for the temples will do.");
    }).catch(() => put("td-now", "Weather isn't loading just now"));
    get(`https://air-quality-api.open-meteo.com/v1/air-quality?${q}&current=us_aqi`).then((d) => {
      const a = d.current?.us_aqi;
      if (a == null) return;
      const w = a <= 50 ? "good" : a <= 100 ? "moderate" : a <= 150 ? "poor for sensitive people" : a <= 200 ? "unhealthy" : "very unhealthy";
      put("td-air", `Air quality index ${Math.round(a)} (US scale): ${w}.${a > 150 ? " A mask helps, especially for elders and children." : ""}`);
    }).catch(() => {});
  }

  /* ---------- Request forms → WhatsApp ---------- */
  const todayISO = new Date(Date.now() + 19800000).toISOString().slice(0, 10);
  document.querySelectorAll("form.request").forEach((form) => {
    form.querySelectorAll('input[type="date"]').forEach((i) => (i.min = todayISO));
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const fields = [...form.elements].filter((x) => x.name);
      let bad = null;
      fields.forEach((x) => {
        const wrong = (x.required && !x.value.trim()) || !x.checkValidity();
        x.classList.toggle("invalid", wrong); x.setAttribute("aria-invalid", String(wrong));
        if (wrong && !bad) bad = x;
      });
      const note = $(".form-status", form);
      form.querySelectorAll(".field-err").forEach((x) => x.remove());
      if (bad) {
        // Say it next to the field, where the visitor is looking
        const say = bad.type === "date" ? (bad.value ? "Please choose today or a later date." : "Please choose a date.") : bad.value.trim() ? "Please check this." : "Please fill this in.";
        bad.insertAdjacentHTML("afterend", `<span class="field-err" role="alert">${say}</span>`);
        note.textContent = ""; bad.focus(); return;
      }
      const val = (x) => (x.type === "date" && x.value ? day(new Date(x.value + "T06:00:00+05:30"), { weekday: "short", day: "numeric", month: "long", year: "numeric" }) : x.value.trim());
      const link = wa([`Namaste Babu Banarasi! ${form.dataset.intro}`, ...fields.filter((x) => x.value.trim()).map((x) => `${x.dataset.label}: ${val(x)}`), ...(form.querySelector("[data-nodate]")?.checked ? ["Preferred date: not decided yet"] : [])].join("\n"));
      window.BB_TRACK?.("Lead", { name: form.dataset.intro });
      window.open(link, "_blank", "noopener");
      note.innerHTML = `WhatsApp has opened with your request. Press send there, and we'll confirm with you. <a href="${esc(link)}" target="_blank" rel="noopener">Didn't open? Tap here.</a>`;
    });
  });
  // "I don't have a date yet" switches the date off
  document.querySelectorAll("[data-nodate]").forEach((c) => c.addEventListener("change", () => {
    const d = c.form.elements.date;
    d.disabled = c.checked; d.required = !c.checked;
    if (c.checked) { d.value = ""; d.classList.remove("invalid"); d.parentElement.querySelector(".field-err")?.remove(); }
  }));
  // "Request a date" links choose the experience and name it at the top of the form
  const what = $("#book-form")?.elements.what, title = $("#book-title");
  if (what && title) {
    const name = () => (title.textContent = `Request: ${what.value}`);
    what.addEventListener("change", name);
    document.addEventListener("click", (e) => {
      const a = e.target.closest?.("[data-pick]");
      if (!a) return;
      what.value = a.dataset.pick; name();
      setTimeout(() => title.focus({ preventScroll: true }), 0);
    });
  }

  /* ---------- Events ---------- */
  const list = $("#events-list");
  if (!list) return;
  const cfg = window.BB_CONFIG || {};
  const api = (path, opt = {}) => fetch(`${cfg.SUPABASE_URL}/rest/v1/${path}`, {
    ...opt, headers: { apikey: cfg.SUPABASE_ANON_KEY, Authorization: `Bearer ${cfg.SUPABASE_ANON_KEY}`, "Content-Type": "application/json" },
  }).then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status))));
  const picture = (s) => (/^(images\/[\w\-./]+|https:\/\/[^\s"'<>]+)$/.test(s || "") && !s.includes("..") ? s : "");
  const price = (p) => (p === 0 ? "Free" : p ? `₹${p.toLocaleString("en-IN")} a person` : "Ask us for the price");

  const card = (e, going) => {
    const at = new Date(e.starts_at), left = e.seats ? Math.max(0, e.seats - going) : null, started = at <= new Date();
    const pic = picture(e.image);
    return `<li class="ev" data-id="${Number(e.id)}">
      ${pic ? `<img src="${esc(pic)}" alt="" loading="lazy" />` : ""}
      <div class="ev-body">
        <p class="ev-when">${day(at)}, ${fmtTime(at)}</p>
        <h3>${esc(e.title)}</h3>
        ${e.summary ? `<p>${esc(e.summary)}</p>` : ""}
        <p class="ev-facts">${esc(e.place)} · ${price(e.price)}</p>
        <p class="ev-count">${going ? `${going} coming` : "Be the first to say you're coming"}${left !== null ? ` · ${left ? `${left} of ${e.seats} seats left` : "Full"}` : ""}</p>
        ${started ? "<p>Happening now.</p>" : left === 0
          ? `<a class="btn btn-line" target="_blank" rel="noopener" href="${esc(wa(`Namaste! "${e.title}" is full. Could you tell me if a seat opens up?`))}">Ask about a seat</a>`
          : `<details class="ev-go"><summary>I'm coming</summary>
          <form novalidate>
            <label>Your name <input name="name" autocomplete="name" required minlength="2" maxlength="80" /></label>
            <label>WhatsApp number <input name="phone" type="tel" inputmode="tel" autocomplete="tel" required maxlength="20" /></label>
            <label>How many of you? <input name="guests" type="number" inputmode="numeric" min="1" max="10" value="1" required /></label>
            <button class="btn btn-maroon" type="submit">Count me in</button>
            <p class="form-note">We use this only to plan the event and reach you about it.</p>
          </form></details>`}
        <p class="ev-status" role="status"></p>
      </div></li>`;
  };

  let events = [], counts = {};
  const load = async () => {
    const since = new Date(Date.now() - 3 * 3600e3).toISOString();
    events = await api(`events?select=id,title,summary,starts_at,ends_at,place,price,seats,image&published=is.true&or=${encodeURIComponent(`(starts_at.gte."${since}",ends_at.gte."${new Date().toISOString()}")`)}&order=starts_at.asc&limit=50`);
    const rows = await api("rpc/event_headcounts", { method: "POST", body: "{}" }).catch(() => []);
    counts = Object.fromEntries(rows.map((r) => [r.event_id, Number(r.going)]));
  };
  const paint = () => { list.innerHTML = events.map((e) => card(e, counts[e.id] || 0)).join(""); $("#events-empty").hidden = events.length > 0; };
  // Tell search engines about real, upcoming events
  const describe = () => {
    if (!events.length) return;
    const tag = document.createElement("script");
    tag.type = "application/ld+json";
    tag.textContent = JSON.stringify(events.map((e) => ({
      "@context": "https://schema.org", "@type": "Event", name: e.title, startDate: e.starts_at, ...(e.ends_at && { endDate: e.ends_at }), ...(e.summary && { description: e.summary }),
      eventStatus: "https://schema.org/EventScheduled", eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
      location: { "@type": "Place", name: e.place, address: { "@type": "PostalAddress", addressLocality: "Varanasi", addressRegion: "Uttar Pradesh", addressCountry: "IN" } },
      ...(picture(e.image) && { image: new URL(e.image, location.origin + "/").href }),
      ...(Number.isFinite(e.price) && { offers: { "@type": "Offer", price: e.price, priceCurrency: "INR", url: "https://babubanarasi.com/events" } }),
      organizer: { "@id": "https://babubanarasi.com/#business", "@type": "Organization", name: "Babu Banarasi", url: "https://babubanarasi.com/" },
    })));
    document.head.append(tag);
  };
  load().then(() => { paint(); describe(); }).catch(() => { events = []; paint(); }).finally(() => { $("#events-loading").hidden = true; });

  const SAY = {
    full: "Sorry, there aren't enough seats left for that many.",
    closed: "This event isn't taking replies any more.",
    invalid: "Please check your name, your number with its country code, and how many of you there are (up to 10).",
    busy: "Too many replies from this connection. Try again in an hour, or message us on WhatsApp.",
  };
  list.addEventListener("submit", async (e) => {
    e.preventDefault();
    const form = e.target, li = form.closest(".ev"), id = Number(li.dataset.id), btn = $("button", form);
    const say = (t) => { $(`.ev[data-id="${id}"] .ev-status`).textContent = t; };
    const name = form.elements.name.value.trim(), phone = form.elements.phone.value.replace(/[\s\-().]/g, ""), guests = Number(form.elements.guests.value);
    if (name.length < 2 || !/^\+?\d{8,15}$/.test(phone) || !Number.isInteger(guests) || guests < 1 || guests > 10) { say(SAY.invalid); return; }
    btn.disabled = true;
    let res;
    try { res = await api("rpc/event_rsvp", { method: "POST", body: JSON.stringify({ p_event: id, p_name: name, p_phone: phone, p_guests: guests }) }); }
    catch (err) { btn.disabled = false; say("That didn't go through. Try again, or message us on WhatsApp."); return; }
    if (res !== "ok") { btn.disabled = false; say(SAY[res] || SAY.closed); return; }
    window.BB_TRACK?.("Lead", { name: "Event reply" });
    try { await load(); paint(); } catch (err) {}
    $(`.ev[data-id="${id}"] .ev-go`)?.remove();
    say("You're on the list. See you there! To change anything, message us on WhatsApp.");
  });
})();
