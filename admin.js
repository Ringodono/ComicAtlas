/* Admin tab: members, events + attendance, prizes + redemptions, join applications.
   Only admins see the tab, and the database refuses these actions for everyone else. */
const Admin = (() => {
  let panel = "members", members = [], events = [], openEvent = null;
  const body = () => $("#admin-body");
  const msg = (text = "", bad = false) => { $("#admin-msg").textContent = text; $("#admin-msg").classList.toggle("bad", bad); };
  const ok = r => { if (!r.ok) msg(r.message, true); return r.ok; };
  const day = d => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  const evDay = d => day(d + "T12:00:00");

  async function show(p = panel) {
    panel = p;
    $$("#admin .admin-tabs .chip").forEach(c => c.classList.toggle("on", c.dataset.panel === p));
    msg();
    body().innerHTML = "<p>Loading…</p>";
    await { members: showMembers, events: showEvents, prizes: showPrizes, apps: showApps }[p]();
  }
  $$("#admin .admin-tabs .chip").forEach(c => c.addEventListener("click", () => { openEvent = null; show(c.dataset.panel); }));

  /* ---------- Members ---------- */
  async function showMembers() {
    const r = await Cloud.admin.members();
    if (!ok(r)) return;
    members = r.data;
    body().innerHTML = `
      <div class="admin-bar"><b>${members.length} accounts</b><input id="m-search" type="search" placeholder="Search student number or name"></div>
      <div class="table-wrap"><table class="admin-table">
        <thead><tr><th>Student no</th><th>Name</th><th>Points</th><th>Joined</th></tr></thead>
        <tbody id="m-rows"></tbody>
      </table></div>`;
    const draw = q => {
      q = q.trim().toLowerCase();
      $("#m-rows").innerHTML = members
        .filter(m => !q || m.student_no.includes(q) || m.display_name.toLowerCase().includes(q))
        .map(m => `<tr><td>${esc(m.student_no)}</td><td>${esc(m.display_name)}${m.is_admin ? '<span class="badge">ADMIN</span>' : ""}</td><td>${m.points}</td><td>${day(m.created_at)}</td></tr>`)
        .join("") || '<tr><td colspan="4">No matches.</td></tr>';
    };
    draw("");
    $("#m-search").addEventListener("input", e => draw(e.target.value));
  }

  /* ---------- Events ---------- */
  async function showEvents() {
    const list = await Cloud.events();
    if (!list) { msg("Couldn't load events.", true); return; }
    events = list;
    if (openEvent) { await showAttendees(openEvent); return; }
    body().innerHTML = `
      <div class="admin-bar"><b>${events.length} events</b><button type="button" class="btn btn-sm btn-yellow" id="ev-new">+ New event</button></div>
      <div id="ev-form-slot"></div>
      <div class="admin-list">${events.map(e => `
        <div class="admin-row">
          <div><b>${evDay(e.date)}${e.time ? " · " + esc(e.time) : ""}</b> · ${e.points} pts<br>${esc(e.title.en)}</div>
          <div class="row-actions">
            <button type="button" class="btn btn-sm btn-blue" data-att="${e.id}">Attendees</button>
            <button type="button" class="btn btn-sm" data-edit="${e.id}">Edit</button>
            <button type="button" class="btn btn-sm btn-red" data-del="${e.id}">Delete</button>
          </div>
        </div>`).join("") || "<p>No events yet.</p>"}
      </div>`;
    $("#ev-new").onclick = () => eventForm();
    $$("[data-edit]", body()).forEach(b => { b.onclick = () => eventForm(events.find(e => e.id === +b.dataset.edit)); });
    $$("[data-att]", body()).forEach(b => { b.onclick = () => { openEvent = +b.dataset.att; showAttendees(openEvent); }; });
    $$("[data-del]", body()).forEach(b => {
      b.onclick = async () => {
        const e = events.find(x => x.id === +b.dataset.del);
        if (!confirm(`Delete "${e.title.en}"?\nIts attendance list goes too, and members lose the points it gave.`)) return;
        if (ok(await Cloud.admin.deleteEvent(e.id))) { await loadPublic(); await showEvents(); msg("Event deleted."); }
      };
    });
  }

  function eventForm(e) {
    const r = e?.raw || {};
    const v = k => esc(r[k] ?? "");
    $("#ev-form-slot").innerHTML = `
      <form id="ev-form" class="admin-form card" novalidate>
        <h3>${e ? "Edit event" : "New event"}</h3>
        <label>Date<input name="date" type="date" value="${v("date")}"></label>
        <label>Time<input name="time" placeholder="16:00" maxlength="20" value="${v("time")}"></label>
        <label>Points<input name="points" type="number" min="0" value="${r.points ?? 10}"></label>
        <label>Title (English)<input name="title_en" maxlength="120" value="${v("title_en")}"></label>
        <label>Title (Turkish)<input name="title_tr" maxlength="120" value="${v("title_tr")}"></label>
        <label>Place (English)<input name="place_en" maxlength="120" value="${v("place_en")}"></label>
        <label>Place (Turkish)<input name="place_tr" maxlength="120" value="${v("place_tr")}"></label>
        <label class="full">Description (English)<textarea name="desc_en" rows="2" maxlength="500">${v("desc_en")}</textarea></label>
        <label class="full">Description (Turkish)<textarea name="desc_tr" rows="2" maxlength="500">${v("desc_tr")}</textarea></label>
        <div class="full row-actions"><button class="btn btn-sm btn-red">Save</button><button type="button" class="btn btn-sm" id="ev-cancel">Cancel</button></div>
      </form>`;
    $("#ev-cancel").onclick = () => { $("#ev-form-slot").innerHTML = ""; };
    $("#ev-form").onsubmit = async ev => {
      ev.preventDefault();
      const f = Object.fromEntries([...new FormData(ev.target)].map(([k, val]) => [k, val.trim()]));
      if (!f.date || !f.title_en || !f.title_tr) { msg("Date and both titles are needed.", true); return; }
      const row = { ...f, points: Math.max(0, parseInt(f.points, 10) || 0) };
      for (const k of ["time", "place_en", "place_tr", "desc_en", "desc_tr"]) row[k] = row[k] || null;
      if (ok(await Cloud.admin.saveEvent(row, e?.id))) { await loadPublic(); await showEvents(); msg("Event saved."); }
    };
    $("#ev-form").scrollIntoView({ block: "nearest" });
  }

  // Accepts numbers separated by new lines, spaces, commas or semicolons (full school emails work too)
  const parseNums = text => {
    const good = new Set(), bad = [];
    for (const raw of text.split(/[\s,;]+/)) {
      const n = raw.trim().toLowerCase().replace(/@st\.atlas\.edu\.tr$/, "");
      if (n) (/^[0-9a-z]{4,20}$/.test(n) ? good.add(n) : bad.push(raw));
    }
    return { good: [...good], bad };
  };

  async function showAttendees(id) {
    const e = events.find(x => x.id === id);
    if (!e) { openEvent = null; return showEvents(); }
    const [r, m] = await Promise.all([Cloud.admin.attendance(id), Cloud.admin.members()]);
    if (!ok(r)) return 0;
    if (m.ok) members = m.data;
    const names = Object.fromEntries(members.map(x => [x.student_no, x.display_name]));
    body().innerHTML = `
      <div class="admin-bar"><button type="button" class="btn btn-sm" id="att-back">← All events</button><b>${esc(e.title.en)} · ${evDay(e.date)} · ${e.points} pts</b></div>
      <form id="att-form" class="admin-form card" novalidate>
        <label class="full">Student numbers of people who came
          <textarea id="att-input" rows="4" placeholder="Paste them here: one per line, or separated by spaces or commas"></textarea></label>
        <div class="full row-actions"><button class="btn btn-sm btn-red">Add attendees</button></div>
      </form>
      <h3>${r.data.length} attended</h3>
      <div class="admin-list">${r.data.map(a => `
        <div class="admin-row">
          <div><b>${esc(a.student_no)}</b> ${names[a.student_no] ? esc(names[a.student_no]) : "<small>(no account yet: they get the points when they sign up)</small>"}</div>
          <div class="row-actions"><button type="button" class="btn btn-sm" data-rm="${esc(a.student_no)}" aria-label="Remove ${esc(a.student_no)}">✕</button></div>
        </div>`).join("")}
      </div>`;
    $("#att-back").onclick = () => { openEvent = null; show("events"); };
    $("#att-form").onsubmit = async ev => {
      ev.preventDefault();
      const { good, bad } = parseNums($("#att-input").value);
      if (!good.length) { msg(bad.length ? `These aren't student numbers: ${bad.join(", ")}` : "Paste at least one student number.", true); return; }
      if (!ok(await Cloud.admin.addAttendance(id, good))) return;
      const before = r.data.length, after = await showAttendees(id), added = after - before, dupes = good.length - added;
      msg(`Added ${added}.` + (dupes ? ` ${dupes} already on the list.` : "") + (bad.length ? ` Skipped (not student numbers): ${bad.join(", ")}` : ""), bad.length > 0);
      refreshAccount();   // in case your own number was on the list
    };
    $$("[data-rm]", body()).forEach(b => {
      b.onclick = async () => {
        if (ok(await Cloud.admin.removeAttendance(id, b.dataset.rm))) { await showAttendees(id); msg(`Removed ${b.dataset.rm}.`); refreshAccount(); }
      };
    });
    return r.data.length;
  }

  /* ---------- Prizes ---------- */
  async function showPrizes() {
    const [p, rd] = await Promise.all([Cloud.admin.allPrizes(), Cloud.admin.redemptions()]);
    if (!ok(p) || !ok(rd)) return;
    body().innerHTML = `
      <form id="pz-form" class="admin-form card" novalidate>
        <h3>Add a prize</h3>
        <label>Icon (emoji)<input name="icon" value="🎁" maxlength="8"></label>
        <label>Cost (points)<input name="cost" type="number" min="1"></label>
        <label>Name (English)<input name="name_en" maxlength="80"></label>
        <label>Name (Turkish)<input name="name_tr" maxlength="80"></label>
        <div class="full row-actions"><button class="btn btn-sm btn-red">Add prize</button></div>
      </form>
      <h3>${p.data.length} prizes</h3>
      <div class="admin-list">${p.data.map(z => `
        <div class="admin-row${z.active ? "" : " off"}">
          <div>${esc(z.icon)} <b>${esc(z.name.en)}</b> / ${esc(z.name.tr)} · ${z.cost} pts${z.active ? "" : " <small>(hidden from the site)</small>"}</div>
          <div class="row-actions">
            <button type="button" class="btn btn-sm" data-toggle="${z.id}">${z.active ? "Hide" : "Show"}</button>
            <button type="button" class="btn btn-sm btn-red" data-pdel="${z.id}">Delete</button>
          </div>
        </div>`).join("") || "<p>No prizes yet, so the site shows “To be announced”.</p>"}
      </div>
      <h3>Redemptions</h3>
      <div class="table-wrap"><table class="admin-table">
        <thead><tr><th>Handed over</th><th>Student no</th><th>Name</th><th>Prize</th><th>Date</th></tr></thead>
        <tbody>${rd.data.map(x => `
          <tr><td><input type="checkbox" data-ful="${x.id}" ${x.fulfilled ? "checked" : ""} aria-label="Handed over"></td>
          <td>${esc(x.student_no)}</td><td>${esc(x.display_name)}</td><td>${esc(x.prize)}</td><td>${day(x.created_at)}</td></tr>`).join("")
          || '<tr><td colspan="5">No redemptions yet.</td></tr>'}
        </tbody>
      </table></div>`;
    $("#pz-form").onsubmit = async ev => {
      ev.preventDefault();
      const f = Object.fromEntries([...new FormData(ev.target)].map(([k, val]) => [k, val.trim()]));
      const cost = parseInt(f.cost, 10);
      if (!f.name_en || !f.name_tr || !(cost > 0)) { msg("Both names and a cost above 0 are needed.", true); return; }
      if (ok(await Cloud.admin.savePrize({ icon: f.icon || "🎁", name_en: f.name_en, name_tr: f.name_tr, cost }))) { await loadPublic(); await showPrizes(); msg("Prize added."); }
    };
    $$("[data-toggle]", body()).forEach(b => {
      b.onclick = async () => {
        const z = p.data.find(x => x.id === +b.dataset.toggle);
        if (ok(await Cloud.admin.savePrize({ active: !z.active }, z.id))) { await loadPublic(); await showPrizes(); }
      };
    });
    $$("[data-pdel]", body()).forEach(b => {
      b.onclick = async () => {
        const z = p.data.find(x => x.id === +b.dataset.pdel);
        if (!confirm(`Delete "${z.name.en}"?`)) return;
        const r = await Cloud.admin.deletePrize(z.id);
        if (!r.ok && r.reason === "23503") { msg("Someone already redeemed this prize, so it can't be deleted. Hide it instead.", true); return; }
        if (ok(r)) { await loadPublic(); await showPrizes(); msg("Prize deleted."); }
      };
    });
    $$("[data-ful]", body()).forEach(c => {
      c.onchange = async () => { if (!ok(await Cloud.admin.setFulfilled(+c.dataset.ful, c.checked))) c.checked = !c.checked; };
    });
  }

  /* ---------- Join applications ---------- */
  const AREA = { socials: "Social media", design: "Design", events: "Events", sponsors: "Sponsors", photo: "Photos & video", writing: "Translation / writing", other: "Other" };
  async function showApps() {
    const [st, r] = await Promise.all([Cloud.admin.staffApplications(), Cloud.admin.applications()]);
    if (!ok(st) || !ok(r)) return;
    body().innerHTML = `
      <h3>${st.data.length} staff applications</h3>
      <div class="apps">${st.data.map(a => `
        <div class="card app">
          <div class="app-head"><b>${esc(a.name)}</b><small>${day(a.created_at)}</small></div>
          <p><b>${esc(a.student_no)}</b> · <a href="mailto:${esc(a.email)}">${esc(a.email)}</a></p>
          ${a.department ? `<p><b>Department:</b> ${esc(a.department)}</p>` : ""}
          <p class="app-areas">${a.areas.map(x => `<span class="badge">${esc(x === "other" && a.other ? "Other: " + a.other : AREA[x] || x)}</span>`).join(" ")}</p>
          <p class="why">${esc(a.help)}</p>
          <button type="button" class="btn btn-sm" data-sdel="${a.id}">Delete</button>
        </div>`).join("") || "<p>No staff applications yet.</p>"}
      </div>
      <h3>${r.data.length} member applications</h3>
      <div class="apps">${r.data.map(a => `
        <div class="card app">
          <div class="app-head"><b>${esc(a.name)}</b><small>${day(a.created_at)}</small></div>
          <a href="mailto:${esc(a.email)}">${esc(a.email)}</a>
          ${[["Grade", a.grade], ["Department", a.department], ["Favorite series", a.favorite]].filter(x => x[1]).map(([k, val]) => `<p><b>${k}:</b> ${esc(val)}</p>`).join("")}
          ${a.why ? `<p class="why">${esc(a.why)}</p>` : ""}
          <button type="button" class="btn btn-sm" data-adel="${a.id}">Delete</button>
        </div>`).join("") || "<p>No applications yet.</p>"}
      </div>`;
    $$("[data-sdel]", body()).forEach(b => {
      b.onclick = async () => {
        if (!confirm("Delete this staff application?")) return;
        if (ok(await Cloud.admin.deleteStaffApplication(+b.dataset.sdel))) { await showApps(); msg("Staff application deleted."); }
      };
    });
    $$("[data-adel]", body()).forEach(b => {
      b.onclick = async () => {
        if (!confirm("Delete this application?")) return;
        if (ok(await Cloud.admin.deleteApplication(+b.dataset.adel))) { await showApps(); msg("Application deleted."); }
      };
    });
  }

  return { show };
})();
