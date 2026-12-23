/* ===========================================================
   BABU BANARASI · PLAN YOUR DAYS + WHAT'S NEAR ME
   Used on experiences.html (#plan and #near-me).

   EDIT PRICES AND TIMES HERE. Costs are rupees per person, [low, high]:
     [0, 0] shows "Free", null shows "Ask us" (our own hosted experiences).
   Hours in PLACES are Banaras time, 24-hour: [[5, 12], [16, 21]] = 5 am-12, 4-9 pm.
   Location is worked out inside the visitor's browser and never sent to us.
   =========================================================== */
(function () {
  const STYLES = [
    {
      id: "packed", name: "One packed day", days: "1 day", pace: "Fast. Up before dawn, back late",
      who: "You have a single day and want the great sights.",
      carry: ["Shoes that slip off easily", "A shawl or scarf for temples", "Power bank", "Water bottle", "Small notes for boats and autos", "Government ID"],
      plan: [["Your day", [
        ["5:00 am", "Subah-e-Banaras at Assi Ghat", "1 hour", [0, 0], "Chants, a morning raga and the dawn aarti."],
        ["6:15 am", "Sunrise boat, Assi to Dashashwamedh", "1 to 1.5 hours", [200, 500], "Shared boat. A private one costs more: agree the price before you board."],
        ["8:00 am", "Kachori and jalebi in the galis", "45 min", [60, 150], "Eat where the queue is. Ram Bhandar in Thatheri Bazaar is the famous one."],
        ["9:00 am", "Kashi Vishwanath darshan", "1.5 to 3 hours", [0, 300], "Free in the general queue. Paid Sugam Darshan is shorter. No phones or bags inside."],
        ["12:30 pm", "Lunch and a rest", "1.5 hours", [200, 500], "Sit down. You've been up since four."],
        ["2:30 pm", "Sarnath: Dhamek Stupa and museum", "2.5 hours with travel", [200, 450], "Auto both ways plus entry. The museum is closed on Fridays."],
        ["5:30 pm", "Ganga aarti at Dashashwamedh", "1.5 hours", [0, 0], "Begins soon after sunset. Come 45 minutes early."],
        ["7:30 pm", "Tamatar chaat, then a paan", "1 hour", [100, 250], "Around Godowlia, on foot. Kashi Chat Bhandar and Deena Chat Bhandar are the best-known names."],
      ]]],
    },
    {
      id: "relaxed", name: "Two relaxed days", days: "2 days", pace: "Easy. One big thing each half-day",
      who: "Families, parents and first-time visitors.",
      carry: ["Shoes that slip off easily", "A shawl or scarf for temples", "Hat and sunscreen", "Any daily medicines", "Water bottle", "Government ID"],
      plan: [
        ["Day 1 · The river and the old city", [
          ["6:00 am", "Sunrise boat along the ghats", "1 to 1.5 hours", [200, 500], "Shared boat. A private one costs more."],
          ["8:00 am", "Breakfast in the galis", "1 hour", [60, 150], "Kachori-sabzi, jalebi and kulhad chai."],
          ["9:30 am", "Kashi Vishwanath darshan", "1.5 to 3 hours", [0, 300], "Free in the general queue. Paid Sugam Darshan is shorter."],
          ["1:00 pm", "Lunch, then rest at your stay", "3 hours", [200, 500], "The city is quieter at noon. So should you be."],
          ["5:15 pm", "Ganga aarti at Dashashwamedh", "1.5 hours", [0, 0], "From the steps, or from a boat for a calmer view."],
          ["7:30 pm", "Chaat and paan", "1 hour", [100, 250], "Around Godowlia."],
        ]],
        ["Day 2 · Sarnath and the loom", [
          ["9:00 am", "Sarnath, unhurried", "3.5 hours with travel", [200, 450], "The stupa, the museum (closed Fridays) and the monasteries."],
          ["1:00 pm", "Lunch", "1 hour", [200, 500], ""],
          ["3:30 pm", "Inside a weaver's home", "1.5 hours", null, "We take you to a master weaver we know."],
          ["6:00 pm", "Tea on a quiet ghat", "1 hour", [20, 60], "Assi or Tulsi, and no plan at all."],
          ["8:00 pm", "Sitar and tabla baithak", "1.5 hours", null, "A small rooftop recital, when our musicians are free."],
        ]],
      ],
    },
    {
      id: "slow", name: "Slow Banaras", days: "4 days", pace: "Unhurried. Two things a day, and long pauses",
      who: "Writers, photographers, couples, and anyone coming back.",
      carry: ["A book or a notebook", "Comfortable walking shoes", "Cotton layers, and a shawl in winter", "Mosquito repellent", "A cloth bag for the bazaars", "Government ID"],
      plan: [
        ["Day 1 · Arrive on the river", [
          ["4:00 pm", "Walk the ghats, Assi to Dashashwamedh", "2 hours", [0, 0], "About 2.5 km. Stop often."],
          ["6:00 pm", "Ganga aarti", "1 hour", [0, 0], "Begins soon after sunset."],
          ["8:00 pm", "Dinner near your stay", "1 hour", [250, 600], ""],
        ]],
        ["Day 2 · The old city", [
          ["6:00 am", "Sunrise boat", "1.5 hours", [200, 500], "Shared boat. A private one costs more."],
          ["8:30 am", "Breakfast, then get lost in the galis", "3 hours", [60, 200], "Thatheri Bazaar, Chowk, and wherever a lane leads."],
          ["4:30 pm", "Kal Bhairav, then Panchganga Ghat", "2 hours", [0, 0], "The city's guardian first, then a quieter stretch of river."],
        ]],
        ["Day 3 · Silk and song", [
          ["10:30 am", "Inside a weaver's home", "2 hours", null, "Watch a motif grow, one thread at a time."],
          ["2:30 pm", "Bharat Kala Bhavan and the BHU campus", "2 hours", [60, 150], "Miniatures, textiles and wide shaded roads. Entry plus an auto."],
          ["8:00 pm", "Sitar and tabla baithak", "1.5 hours", null, "A small rooftop recital, when our musicians are free."],
        ]],
        ["Day 4 · Sarnath, and across the river", [
          ["7:30 am", "Sarnath in the cool of the morning", "4 hours with travel", [200, 450], "Sit under the trees. The museum opens at 9 and closes on Fridays."],
          ["2:30 pm", "Ramnagar Fort", "2.5 hours with travel", [200, 450], "The old Maharaja's fort and museum, across the Ganga."],
          ["6:00 pm", "One last chai at Assi", "As long as you like", [20, 60], ""],
        ]],
      ],
    },
  ];

  // Who's travelling: practical tips and what to pack
  const WHO = [
    { n: "Parents and elders", tips: ["Stay near a ghat you can reach by road, like Assi. The old lanes are too narrow for cars.", "Ghat steps are steep and can be wet. Watch the aarti from a boat or a chair instead of the steps.", "Take temples early, and one big outing a day."], carry: ["Daily medicines and a prescription copy", "A walking stick or grippy sandals", "A light folding stool"] },
    { n: "With children", tips: ["A sunrise boat works better than a late aarti: it's shorter, and there's more to see.", "Hold hands in the galis. Scooters and bulls share them.", "Sarnath's lawns are the easiest place to let them run."], carry: ["Snacks they know", "Wet wipes and hand sanitiser", "A card with your phone number in their pocket"] },
    { n: "Women on their own", tips: ["Choose a stay on a lit road, and ask them to arrange your late return.", "The main ghats are lively until after the aarti. Keep to them after dark rather than the empty stretches.", "Agree fares first, and share your live location with someone. Helpline: 112, or 1090 for women in Uttar Pradesh."], carry: ["Power bank", "A scarf for temples", "Your stay's address, written in Hindi"] },
    { n: "Couples", tips: ["Take a private boat at first light, before the big boats start.", "Leave one afternoon with nothing in it.", "Public affection is best kept low-key near temples and ghats."], carry: ["A shawl for the river at dawn", "Something good to wear for a baithak"] },
    { n: "Photographers", tips: ["The ghats face east, so the first hour after sunrise is the one to plan around.", "Ask before you photograph anyone, sadhus included.", "Never at Manikarnika or Harishchandra, the cremation ghats."], carry: ["A fast lens for the lanes", "A dust and damp cover", "Spare batteries and cards"] },
    { n: "Pilgrims", tips: ["Kashi Vishwanath is quietest on ordinary weekdays. Mondays and Shravan draw the longest queues.", "Many visit Kal Bhairav as well, the guardian of the city.", "Leave phones, bags and leather at your stay so you can skip the locker queue."], carry: ["Government ID", "Simple traditional clothes", "A small bottle for Ganga jal"] },
  ];

  // Straight-line positions, good enough for "what's close". Directions open in Google Maps by name.
  const PLACES = [
    { n: "Assi Ghat", at: [25.28904, 83.00697], h: [[4.5, 21]], best: [4.5, 7], d: "45 min", c: [0, 0], x: "Subah-e-Banaras at dawn, chai and conversation by evening.", eat: "Pappu ki Adi for chai and debate" },
    { n: "Tulsi Ghat", at: [25.29024, 83.00634], h: [[5, 20]], d: "20 min", c: [0, 0], x: "Where Tulsidas is said to have written much of the Ramcharitmanas." },
    { n: "Chet Singh Ghat", at: [25.29522, 83.00712], h: [[5, 19]], d: "20 min", c: [0, 0], x: "A riverside fort, and a quiet stretch of steps." },
    { n: "Darbhanga Ghat", at: [25.30522, 83.00954], h: [[5, 20]], d: "15 min", c: [0, 0], x: "One of the most striking facades on the river." },
    { n: "Dashashwamedh Ghat", at: [25.3070, 83.0103], h: [[5, 21.5]], best: [17, 19.5], d: "1 to 1.5 hours", c: [0, 0], x: "The evening Ganga aarti begins here soon after sunset.", eat: "Kashi Chat Bhandar in Godowlia for tamatar chaat" },
    { n: "Man Mandir Ghat", at: [25.3077, 83.0107], h: [[6, 18]], d: "30 min", c: [0, 0], x: "Raja Man Singh's palace above the steps. The observatory inside has a separate ticket." },
    { n: "Kashi Vishwanath Temple", at: [25.31082, 83.01067], h: [[4, 22]], d: "1.5 to 3 hours", c: [0, 300], x: "Free in the general queue. Leave phones and bags in a locker.", eat: "Blue Lassi in Kachori Gali" },
    { n: "Scindia Ghat", at: [25.31206, 83.01543], h: [[5, 19]], d: "20 min", c: [0, 0], x: "Look for the Shiva temple leaning into the water." },
    { n: "Thatheri Bazaar", at: [25.3137, 83.0125], h: [[7, 20]], best: [7, 10], d: "1 hour", c: [60, 200], x: "Brass, sweets, and kachori-jalebi in the morning.", eat: "Ram Bhandar for kachori and jalebi, mornings" },
    { n: "Panchganga Ghat", at: [25.31502, 83.01798], h: [[5, 19]], d: "30 min", c: [0, 0], x: "Where five rivers are said to meet." },
    { n: "Kal Bhairav Temple", at: [25.3178, 83.0146], h: [[5, 13], [16.5, 21]], d: "45 min", c: [0, 0], x: "The guardian of the city." },
    { n: "Namo Ghat", at: [25.32505, 83.0346], h: [[6, 21]], d: "45 min", c: [0, 0], x: "The new northern ghat, with wide steps and giant folded hands." },
    { n: "Durga Temple", at: [25.28862, 82.99927], h: [[5, 12], [16, 21]], d: "30 min", c: [0, 0], x: "A deep red temple beside its own tank." },
    { n: "Sankat Mochan Temple", at: [25.28214, 82.99998], h: [[5, 11.5], [16, 21]], d: "45 min", c: [0, 0], x: "Hanuman's temple, founded by Tulsidas. Mind the monkeys." },
    { n: "Bharat Kala Bhavan", at: [25.27143, 82.99579], h: [[10.5, 17]], shut: [0], d: "1.5 hours", c: [10, 50], x: "The university museum: miniatures, sculpture and old textiles." },
    { n: "Ramnagar Fort", at: [25.26971, 83.0245], h: [[10, 16.5]], d: "1.5 hours", c: [20, 100], x: "The old Maharaja's fort and museum, across the river." },
    { n: "Dhamek Stupa, Sarnath", at: [25.38084, 83.02452], h: [[7, 17]], d: "1 hour", c: [25, 50], x: "Where the Buddha gave his first sermon." },
    { n: "Sarnath Museum", at: [25.37948, 83.02354], h: [[9, 17]], shut: [5], d: "1 hour", c: [5, 25], x: "The Ashoka Lion Capital itself. Closed on Fridays." },
    { n: "Chaukhandi Stupa, Sarnath", at: [25.37407, 83.02366], h: [[7, 17]], d: "20 min", c: [25, 50], x: "A brick stupa with an octagonal Mughal tower on top." },
  ];

  const $ = (s, r = document) => r.querySelector(s);
  const inr = (n) => "₹" + n.toLocaleString("en-IN");
  const cost = (c) => (!c ? "Ask us" : c[1] === 0 ? "Free" : c[0] === 0 ? `Free to ${inr(c[1])}` : `${inr(c[0])}–${c[1].toLocaleString("en-IN")}`);
  const wa = (text) => `https://wa.me/${SITE.WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;

  /* ---------- Pick your pace ---------- */
  // Stops we host ourselves lead to the request form with the experience already chosen (names match the form's list)
  const HOSTED = [[/weaver/i, "Inside a Weaver's Home"], [/baithak/i, "Sitar & Tabla Baithak"], [/cook/i, "A Banarasi cooking morning"]];
  const price = (n, c) => {
    if (c) return `<span>${cost(c)}</span>`;
    const h = HOSTED.find(([re]) => re.test(n));
    return `<span><a href="#book-form"${h ? ` data-pick="${h[1].replace("&", "&amp;")}"` : ""}>Request a date</a></span>`;
  };
  const box = $("#plan-out"), tabs = $("#plan-tabs");
  function showStyle(id) {
    const s = STYLES.find((x) => x.id === id) || STYLES[0];
    tabs.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.id === s.id)));
    const priced = s.plan.flatMap(([, stops]) => stops).filter((x) => x[3]);
    const lo = priced.reduce((t, x) => t + x[3][0], 0), hi = priced.reduce((t, x) => t + x[3][1], 0);
    const hosted = s.plan.some(([, stops]) => stops.some((x) => !x[3]));
    const wide = innerWidth > 860; // on a phone, later days start folded
    box.innerHTML = `
      <div class="pl-sum">
        <p><span>Pace</span>${s.pace}</p>
        <p><span>Good for</span>${s.who}</p>
        <p><span>Per person, about</span><strong>${inr(lo)} to ${inr(hi)}</strong>${hosted ? " plus our hosted visits" : ""}</p>
      </div>
      ${s.plan.map(([title, stops], i) => `
        <details class="pl-daybox"${i === 0 || wide ? " open" : ""}><summary><h3 class="pl-day">${title}</h3></summary>
        <ol class="pl-stops">${stops.map(([t, n, d, c, x]) => `
          <li><p class="pl-t">${t}</p><div><h4>${n}</h4>${x ? `<p>${x}</p>` : ""}</div><p class="pl-f"><span>${d}</span>${price(n, c)}</p></li>`).join("")}
        </ol></details>`).join("")}
      <div class="pl-carry"><h3>Carry with you</h3><ul>${s.carry.map((x) => `<li>${x}</li>`).join("")}</ul></div>
      <p class="pl-note">Times follow the sun, so they shift through the year. Costs are our estimate in rupees for Indian visitors and leave out your stay. Entry fees are higher for foreign visitors. Please check prices on the day.</p>
      <a class="btn btn-maroon" target="_blank" rel="noopener" href="${wa(`Namaste Babu Banarasi! I like the "${s.name}" plan (${s.days}) on your website. Could you help me plan it?\nMy dates: `)}">Plan this with us</a>`;
  }
  if (box && tabs) {
    tabs.innerHTML = STYLES.map((s) => `<button type="button" data-id="${s.id}" aria-pressed="false"><strong>${s.name}</strong><span>${s.days}</span></button>`).join("");
    tabs.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) showStyle(b.dataset.id); });
    showStyle(STYLES[0].id);
  }

  /* ---------- Who's travelling ---------- */
  const whoTabs = $("#who-tabs"), whoOut = $("#who-out");
  if (whoTabs && whoOut) {
    const li = (a) => a.map((x) => `<li>${x}</li>`).join("");
    const showWho = (i) => {
      whoTabs.querySelectorAll("button").forEach((b, k) => b.setAttribute("aria-pressed", String(k === i)));
      whoOut.innerHTML = `<div class="who-cols"><div><h4>Good to know</h4><ul>${li(WHO[i].tips)}</ul></div><div><h4>Also carry</h4><ul>${li(WHO[i].carry)}</ul></div></div>`;
    };
    whoTabs.innerHTML = WHO.map((w) => `<button type="button" aria-pressed="false">${w.n}</button>`).join("");
    whoTabs.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) showWho([...whoTabs.children].indexOf(b)); });
    showWho(0);
  }

  /* ---------- What's near me ---------- */
  const out = $("#near-out"), pick = $("#near-pick"), go = $("#near-go"), msg = $("#near-msg");
  if (!out || !pick || !go) return;

  const KEY = "bb-visited";
  let seen = new Set();
  try { seen = new Set(JSON.parse(localStorage.getItem(KEY)) || []); } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify([...seen])); } catch (e) {} };

  const km = ([a, b], [c, d]) => {
    const r = Math.PI / 180, x = Math.sin(((c - a) * r) / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin(((d - b) * r) / 2) ** 2;
    return 12742 * Math.asin(Math.sqrt(x));
  };
  // Banaras time, wherever the phone thinks it is
  const now = () => { const t = new Date(Date.now() + 19800000); return { h: t.getUTCHours() + t.getUTCMinutes() / 60, day: t.getUTCDay() }; };
  const isOpen = (p, t) => !(p.shut || []).includes(t.day) && p.h.some(([a, b]) => t.h >= a && t.h < b - 0.25);

  const clock = (h) => { const m = Math.round((h % 1) * 60), H = Math.floor(h) % 24; return `${H % 12 || 12}${m ? `:${String(m).padStart(2, "0")}` : ""} ${H < 12 ? "am" : "pm"}`; };
  const atBest = (p, t) => p.best && t.h >= p.best[0] && t.h < p.best[1] && isOpen(p, t);
  // "Usually open till 8 pm", or when it next opens
  const hours = (p, t) => {
    if (isOpen(p, t)) return `Usually open till ${clock(p.h.find(([a, b]) => t.h >= a && t.h < b)[1])}`;
    const shut = (d) => (p.shut || []).includes(d % 7);
    const later = !shut(t.day) && p.h.find(([a]) => a > t.h);
    if (later) return `Opens around ${clock(later[0])}`;
    return `Opens ${shut(t.day + 1) ? "the day after tomorrow" : "tomorrow"}, around ${clock(p.h[0][0])}`;
  };

  let from = null, fromName = "", count = 3;
  const START = ["Assi Ghat", "Dashashwamedh Ghat", "Kashi Vishwanath Temple", "Dhamek Stupa, Sarnath"];
  const showStart = () => {
    out.innerHTML = `<div class="near-start"><p>Popular starting points</p>${START.map((n) => `<button type="button" data-from="${n}">${n.replace(" Temple", "").replace("Dhamek Stupa, ", "")}</button>`).join("")}</div>`;
  };
  function showNear() {
    if (!from) return showStart();
    const t = now();
    const all = PLACES.filter((p) => p.n !== fromName && !seen.has(p.n)).map((p) => ({ ...p, km: km(from, p.at) * 1.3 })).filter((p) => p.km > 0.08);
    const open = all.filter((p) => isOpen(p, t));
    // Nearest first, with a nudge for places that are at their best right now
    const rank = (p) => p.km - (atBest(p, t) ? 1 : 0);
    const sorted = (open.length ? open : all).sort((a, b) => rank(a) - rank(b)), next = sorted.slice(0, count);
    const names = [...seen];
    const trail = names.length ? `<p class="near-seen">Seen so far: ${names.join(", ")}. <button type="button" data-undo>Undo last</button> <button type="button" class="near-reset">Clear all</button></p>` : "";
    const q = (w) => `https://www.google.com/maps/search/${encodeURIComponent(fromName ? `${w} near ${fromName}, Varanasi` : `${w} near me`)}`;
    const needs = `<p class="near-needs"><span>Need something else ${fromName ? `near ${fromName}` : "nearby"}?</span>${[["Food", "restaurants"], ["Chai", "tea stall"], ["Toilets", "public toilet"], ["ATM", "ATM"], ["Pharmacy", "pharmacy"]].map(([l, w]) => `<a target="_blank" rel="noopener" href="${q(w)}">${l}</a>`).join("")}</p>`;
    const here = PLACES.find((p) => p.n === fromName)?.eat;
    const local = here ? `<p class="near-eat">While you're here: ${here}.</p>` : "";
    if (!next.length) { msg.textContent = all.length ? "Nothing else is open just now." : "You've seen everything on our list."; out.innerHTML = trail + needs; return; }
    msg.textContent = open.length
      ? `It's ${clock(Math.floor(t.h * 12) / 12)} in Banaras. Usually open now, closest to ${fromName || "you"}:`
      : `Most places are closed at this hour. Closest to ${fromName || "you"} for later:`;
    out.innerHTML = `${local}<ol class="near-list">${next.map((p) => {
      const walk = p.km <= 2.5;
      const far = p.km < 0.95 ? `${Math.max(1, Math.round(p.km * 10)) * 100} m` : `${p.km.toFixed(1)} km`;
      return `<li>
        <p class="near-far">${walk ? `${Math.max(2, Math.round(p.km * 15))} min walk` : "Take an auto"} · about ${far}</p>
        <h3>${p.n}</h3>
        <p class="near-open">${atBest(p, t) ? "<strong>Best time to go is now.</strong> " : ""}${hours(p, t)}</p>
        <p>${p.x}</p>
        ${p.eat ? `<p class="near-eat">Famous close by: ${p.eat}.</p>` : ""}
        <p class="near-facts">Allow ${p.d} · ${cost(p.c)}</p>
        <div class="near-act"><a class="near-go-to" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(p.n + ", Varanasi")}&travelmode=${walk ? "walking" : "driving"}">Directions<span class="sr"> to ${p.n}</span> ↗</a>
        <button type="button" data-next="${p.n}" aria-label="I've reached ${p.n}. Show what's next">I've reached</button>
        <button type="button" data-skip="${p.n}" aria-label="Already seen ${p.n}. Suggest another">Already seen</button></div></li>`;
    }).join("")}</ol>${sorted.length > next.length ? `<button type="button" class="near-more">Show more places</button>` : ""}${trail}${needs}`;
  }

  const GROUPS = [["Ghats", / Ghat$/], ["Temples", /Temple$/], ["Sarnath", /Sarnath/], ["Museums, forts and markets", /./]];
  const left = new Set(PLACES);
  pick.insertAdjacentHTML("beforeend", GROUPS.map(([g, re]) => {
    const mine = [...left].filter((p) => re.test(p.n));
    mine.forEach((p) => left.delete(p));
    return `<optgroup label="${g}">${mine.map((p) => `<option>${p.n}</option>`).join("")}</optgroup>`;
  }).join(""));
  const startAt = (name) => {
    const p = PLACES.find((x) => x.n === name);
    if (!p) return;
    from = p.at; fromName = p.n; count = 3; pick.value = p.n; showNear();
  };
  pick.addEventListener("change", () => startAt(pick.value));
  showStart();

  go.addEventListener("click", () => {
    if (!navigator.geolocation) { msg.textContent = "This browser can't share a location. Choose where you are from the list."; return; }
    go.disabled = true; msg.textContent = "Finding you…";
    navigator.geolocation.getCurrentPosition((pos) => {
      go.disabled = false;
      const here = [pos.coords.latitude, pos.coords.longitude];
      if (km(here, [25.3109, 83.0107]) > 25) {
        from = null; fromName = ""; pick.value = ""; showStart();
        msg.textContent = "You're not in Banaras yet. Pick a starting point to see what's around it.";
        return;
      }
      from = here; fromName = ""; count = 3; pick.value = ""; showNear();
    }, () => {
      go.disabled = false;
      msg.textContent = "We couldn't get your location. Pick a starting point instead.";
      if (!from) showStart();
    }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 });
  });

  out.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const { next, skip, from: start } = b.dataset;
    if (start) startAt(start);
    else if (next) { if (fromName) seen.add(fromName); seen.add(next); save(); startAt(next); }
    else if (skip) { seen.add(skip); save(); showNear(); }
    else if ("undo" in b.dataset) { seen.delete([...seen].pop()); save(); showNear(); }
    else if (b.matches(".near-reset")) { seen.clear(); save(); showNear(); }
    else if (b.matches(".near-more")) {
      const had = count; count += 3; showNear();
      out.querySelectorAll(".near-go-to")[had]?.focus({ preventScroll: true });
      return;
    }
    msg.focus({ preventScroll: true });
    // Bring the new list into view only if it isn't already
    const top = msg.getBoundingClientRect().top;
    if (top < 90 || top > innerHeight * 0.6) window.scrollBy({ top: top - 110, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  });
})();
