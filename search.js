/* ===========================================================
   One search box for the whole site (homepage)
   Finds sarees (products.json) and the cards on the Stays,
   Experiences and Pantry pages (anything marked data-search),
   plus the guides. The index is built the first time someone
   uses the box, so the homepage stays light.
   =========================================================== */
(function () {
  const form = document.getElementById("site-search");
  if (!form) return;
  const input = form.querySelector("input"), panel = document.getElementById("ss-panel");
  const list = document.getElementById("ss-results"), status = document.getElementById("ss-status");

  const ORDER = ["Sarees", "Stays", "Experiences", "Pantry"];
  // Always-there entries: each vertical's own page, and the long guides
  const BASE = [
    { v: "Sarees", t: "All handloom sarees", d: "Katan, Kadwa, Organza, Tanchoi, Tussar, Georgette", k: "saree sari silk banarasi handloom shop buy katan kadwa kadhua organza tanchoi tussar georgette bridal wedding festive gift", u: "/shop", base: true },
    { v: "Sarees", t: "How to identify a pure Banarasi silk saree", d: "Guide", k: "real fake pure silk mark test zari handloom powerloom", u: "/banarasi-saree-guide" },
    { v: "Sarees", t: "The weaves of Banaras", d: "Fabrics, motifs and techniques", k: "weave weaving motif technique loom weaver craft", u: "/shop#weaves" },
    { v: "Stays", t: "All stays", d: "By the ghats in Varanasi, and in Sarnath", k: "stay hotel room homestay guest house accommodation book booking ghat sarnath night", u: "/stays", base: true },
    { v: "Experiences", t: "All experiences", d: "Boats, aarti, food, music, festivals, Sarnath", k: "experience tour things to do activity trip plan itinerary guide", u: "/experiences", base: true },
    { v: "Experiences", t: "Plan your days", d: "One, two or four days, with times and costs", k: "itinerary plan trip one day two days slow travel cost budget schedule", u: "/experiences#plan" },
    { v: "Experiences", t: "Where to next?", d: "Places close to you that are usually open now", k: "near me nearby location map next place", u: "/experiences#near-me" },
    { v: "Experiences", t: "Today in Banaras", d: "Sunrise, aarti time, weather and air quality", k: "today now weather sunrise sunset aarti time timing temperature air quality aqi", u: "/today" },
    { v: "Experiences", t: "Events", d: "Music evenings, walks and workshops", k: "event events baithak concert workshop walk rsvp gathering", u: "/events" },
    { v: "Experiences", t: "Varanasi itinerary: 1, 2 or 4 days", d: "Guide", k: "itinerary days plan schedule hour", u: "/varanasi-itinerary" },
    { v: "Sarees", t: "Weddings & gifting", d: "Bridal, family and gift orders", k: "wedding bride bridal gift gifting corporate diwali shaadi trousseau bulk", u: "/weddings-gifting" },
    { v: "Sarees", t: "Book a video viewing", d: "See the real saree on a call", k: "video call live viewing appointment", u: "/shop#video-call" },
    { v: "Experiences", t: "The history of Varanasi", d: "Guide", k: "history kashi banaras benares old ancient manuscript kabir ravidas tulsidas ghalib twain buddha sarnath premchand bismillah khan ravi shankar people poets saints library upanishad prinsep", u: "/history-of-varanasi" },
    { v: "Experiences", t: "Things to do in Varanasi", d: "Guide", k: "things to do itinerary sightseeing ghats temples", u: "/things-to-do-in-varanasi" },
    { v: "Experiences", t: "Ganga aarti timings by month", d: "When it starts and where to sit", k: "ganga aarti time timing evening dashashwamedh sunset boat seat morning assi", u: "/ganga-aarti-varanasi" },
    { v: "Sarees", t: "Banarasi saree weaves, and how to buy", d: "Katan, Organza, Georgette, Tussar, Tanchoi", k: "banarasi silk saree katan organza kora georgette tussar tanchoi kadwa price buy video", u: "/banarasi-sarees" },
    { v: "Experiences", t: "Famous places to eat in Banaras", d: "Ram Bhandar, Kashi Chat Bhandar, Blue Lassi and more", k: "ram bhandar shree ram kashi chat bhandar deena chaat blue lassi pahalwan chachi kachori badal baba thandai shreeji markandey malaiyo keshav tambul paan pappu chai rajbandhu baati chokha restaurant shop famous", u: "/varanasi-food-guide" },
    { v: "Experiences", t: "Where to shop in Varanasi", d: "Brass, wooden toys, books and silk", k: "shopping market bazaar thatheri vishwanath gali khojwa wooden toys harmony book shop souvenir", u: "/things-to-do-in-varanasi#where-to-shop" },
    { v: "Stays", t: "Other stays Banaras is known for", d: "Heritage hotels and palaces", k: "brijrama palace taj nadesar suryauday haveli ganges view hotel heritage", u: "/stays#landmark-stays" },
    { v: "Experiences", t: "What to eat in Varanasi, and when", d: "Guide", k: "food eat street food kachori chaat lassi paan malaiyo", u: "/varanasi-food-guide" },
    { v: "Experiences", t: "Festivals of Varanasi, month by month", d: "Guide", k: "festival calendar dev deepawali diwali holi mahashivratri chhath", u: "/varanasi-festivals" },
    { v: "Pantry", t: "The Pantry", d: "Staples from our own fields", k: "pantry food farm organic grocery mango achaar pickle atta flour thandai masala spices", u: "/pantry", base: true },
  ];
  const PAGES = [["/stays", "Stays"], ["/experiences", "Experiences"], ["/pantry", "Pantry"]];

  const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/&/g, " and ");
  const clean = (s) => String(s || "").replace(/\s+/g, " ").trim();
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const inr = (n) => "₹" + Number(n).toLocaleString("en-IN");

  let index = null, loading = null, results = [], active = -1;

  function build() {
    if (index) return Promise.resolve(index);
    if (loading) return loading;
    const items = BASE.slice();
    const products = fetch("products.json").then((r) => r.json()).then((data) => {
      (Array.isArray(data) ? data : data.products || []).forEach((p) => items.push({
        v: "Sarees", t: p.name, d: [p.fabric, p.technique, p.price ? inr(p.price) : ""].filter(Boolean).join(" · "),
        k: [p.colour, (p.occasions || []).join(" "), "saree"].join(" "), u: `/product?id=${encodeURIComponent(p.id)}`,
      }));
    }).catch(() => {});
    const pages = PAGES.map(([url, v]) => fetch(url).then((r) => r.text()).then((txt) => {
      const doc = new DOMParser().parseFromString(txt, "text/html");
      doc.querySelectorAll("[data-search]").forEach((el) => {
        const h = el.querySelector("h3");
        if (!h) return;
        const tag = el.querySelector(".exp-tag, .stay-loc, .pp-when, .fest-when, .dish-when");
        const p = [...el.querySelectorAll("p")].find((x) => !x.matches(".stay-loc, .fest-when"));
        items.push({ v, t: clean(h.textContent), d: clean(tag?.textContent), k: clean(p?.textContent), u: el.id ? `${url}#${el.id}` : url });
      });
    }).catch(() => {}));
    loading = Promise.all([products, ...pages]).then(() => {
      index = items.map((it) => ({ ...it, nt: norm(it.t), hay: norm(`${it.t} ${it.d} ${it.k} ${it.v}`) }));
      return index;
    });
    return loading;
  }

  function search(q) {
    const words = norm(q).split(/[^a-z0-9₹]+/).filter(Boolean).map((w) => (w.length > 3 && w.endsWith("s") ? w.slice(0, -1) : w));
    if (!words.length) return [];
    // Every word must match; if nothing does, fall back to anything matching some of the words
    let pool = index.filter((it) => words.every((w) => it.hay.includes(w)));
    if (!pool.length && words.length > 1) pool = index.filter((it) => words.some((w) => it.hay.includes(w)));
    return pool
      .map((it) => {
        let score = 0;
        words.forEach((w) => {
          if (it.nt.includes(w)) score += 3;
          if (new RegExp(`(^|\\s)${w}`).test(it.nt)) score += 2;
          if (norm(it.v).startsWith(w)) score += it.base ? 6 : 1;
        });
        return { it, score };
      })
      .sort((a, b) => b.score - a.score || ORDER.indexOf(a.it.v) - ORDER.indexOf(b.it.v))
      .slice(0, 8)
      .map((x) => x.it);
  }

  function setActive(i) {
    const opts = list.querySelectorAll("[role=option]");
    opts.forEach((o, n) => o.setAttribute("aria-selected", String(n === i)));
    active = i;
    if (i >= 0 && opts[i]) { input.setAttribute("aria-activedescendant", opts[i].id); opts[i].scrollIntoView({ block: "nearest" }); }
    else input.removeAttribute("aria-activedescendant");
  }

  function show(open) {
    panel.hidden = !open;
    input.setAttribute("aria-expanded", String(open));
    if (!open) setActive(-1);
  }

  function render(q) {
    if (!q.trim()) { results = []; list.innerHTML = ""; show(false); return; }
    results = search(q);
    active = -1;
    list.innerHTML = results.map((it, n) => `<li role="option" id="ss-opt-${n}" aria-selected="false">
        <a href="${esc(it.u)}" tabindex="-1"><span class="ss-tag">${esc(it.v)}</span><span class="ss-title">${esc(it.t)}</span>${it.d ? `<span class="ss-desc">${esc(it.d)}</span>` : ""}</a></li>`).join("");
    const num = (typeof SITE !== "undefined" && SITE.WHATSAPP_NUMBER) || "918826281878";
    const ask = `https://wa.me/${num}?text=${encodeURIComponent(`Namaste Babu Banarasi! I was looking for: ${q.trim()}`)}`;
    status.innerHTML = results.length
      ? `${results.length} ${results.length === 1 ? "match" : "matches"}`
      : `Nothing found for “${esc(q.trim())}”. <a href="${ask}" target="_blank" rel="noopener">Ask us on WhatsApp</a>`;
    show(true);
  }

  let typed = 0;
  input.addEventListener("focus", () => { build(); });
  input.addEventListener("input", () => {
    const q = input.value, n = ++typed;
    if (index) render(q);
    else { status.textContent = "Searching…"; show(!!q.trim()); build().then(() => { if (n === typed) render(input.value); }); }
  });
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown" && results.length) { e.preventDefault(); show(true); setActive((active + 1) % results.length); }
    else if (e.key === "ArrowUp" && results.length) { e.preventDefault(); setActive(active <= 0 ? results.length - 1 : active - 1); }
    else if (e.key === "Escape") { if (!panel.hidden) { e.preventDefault(); show(false); } else input.value = ""; }
  });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const go = () => {
      if (!results.length) render(input.value);
      const pick = results[active >= 0 ? active : 0];
      if (pick) location.href = pick.u;
    };
    index ? go() : build().then(() => { render(input.value); go(); });
  });
  list.addEventListener("mousemove", (e) => {
    const li = e.target.closest("[role=option]");
    if (li) setActive([...list.children].indexOf(li));
  });
  document.addEventListener("click", (e) => { if (!form.contains(e.target)) show(false); });
})();
