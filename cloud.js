/* Thin wrapper around Supabase. script.js and admin.js only talk to `Cloud`. */
const Cloud = (() => {
  const enabled = !!(BACKEND.url && BACKEND.anonKey && window.supabase);
  const sb = enabled ? window.supabase.createClient(BACKEND.url, BACKEND.anonKey) : null;
  const fail = e => ({ ok: false, reason: e?.code || "error", message: e?.message || "Something went wrong" });
  const done = ({ data, error }) => error ? fail(error) : { ok: true, data };
  const toEvent = r => ({
    id: r.id, date: r.date, time: r.time || "", points: r.points,
    title: { en: r.title_en, tr: r.title_tr },
    place: r.place_en ? { en: r.place_en, tr: r.place_tr || r.place_en } : null,
    desc: r.desc_en ? { en: r.desc_en, tr: r.desc_tr || r.desc_en } : null,
    raw: r
  });
  const toPrize = r => ({ id: r.id, icon: r.icon, cost: r.cost, active: r.active, name: { en: r.name_en, tr: r.name_tr } });

  return {
    enabled,
    onAuth: cb => sb.auth.onAuthStateChange((_ev, session) => cb(session)),
    async session() { return (await sb.auth.getSession()).data.session; },

    async signUp(email, password, name) {
      const { data, error } = await sb.auth.signUp({ email, password, options: { data: { display_name: name } } });
      return error ? fail(error) : { ok: true, needsConfirm: !data.session };
    },
    async signIn(email, password) {
      const { error } = await sb.auth.signInWithPassword({ email, password });
      return error ? fail(error) : { ok: true };
    },
    signOut: () => sb.auth.signOut(),
    async setPassword(password) {
      const { error } = await sb.auth.updateUser({ password });
      return error ? fail(error) : { ok: true };
    },

    async account() {
      // Filter by my own id/number: admins are allowed to read everyone's rows
      const uid = (await sb.auth.getSession()).data.session?.user.id;
      const p = await sb.from("profiles").select("display_name,student_no,is_admin").eq("id", uid).maybeSingle();
      const [pts, att] = await Promise.all([
        sb.rpc("my_points"),
        sb.from("attendance").select("event_id").eq("student_no", p.data?.student_no || "")
      ]);
      return {
        name: p.data?.display_name || "", studentNo: p.data?.student_no || "", isAdmin: !!p.data?.is_admin,
        points: pts.data ?? 0, attended: (att.data || []).map(r => r.event_id)
      };
    },
    async events() {
      const { data, error } = await sb.from("events").select("*").order("date");
      return error ? null : data.map(toEvent);
    },
    async prizes() {
      const { data } = await sb.from("prizes").select("*").order("cost");
      return (data || []).map(toPrize);
    },
    async memberCount() {
      const { data, error } = await sb.rpc("member_count");
      return error ? null : data;
    },
    async redeem(prizeId) {
      const { data, error } = await sb.rpc("redeem_prize", { p_prize_id: prizeId });
      return error ? fail(error) : data;
    },
    async apply(f) {
      const { error } = await sb.from("join_requests").insert(f);
      return error ? fail(error) : { ok: true };
    },
    async applyStaff(f) {
      const { error } = await sb.from("staff_applications").insert(f);
      return error ? fail(error) : { ok: true };
    },

    /* ---------- Admin (the database refuses these for non-admins) ---------- */
    admin: {
      members: async () => done(await sb.rpc("admin_members")),
      redemptions: async () => done(await sb.rpc("admin_redemptions")),
      setFulfilled: async (id, fulfilled) => done(await sb.from("redemptions").update({ fulfilled }).eq("id", id)),
      saveEvent: async (row, id) => done(id ? await sb.from("events").update(row).eq("id", id) : await sb.from("events").insert(row)),
      deleteEvent: async id => done(await sb.from("events").delete().eq("id", id)),
      attendance: async eventId => done(await sb.from("attendance").select("student_no,created_at").eq("event_id", eventId).order("created_at")),
      addAttendance: async (eventId, nums) => done(await sb.from("attendance")
        .upsert(nums.map(n => ({ event_id: eventId, student_no: n })), { onConflict: "event_id,student_no", ignoreDuplicates: true })),
      removeAttendance: async (eventId, num) => done(await sb.from("attendance").delete().eq("event_id", eventId).eq("student_no", num)),
      allPrizes: async () => { const r = done(await sb.from("prizes").select("*").order("cost")); if (r.ok) r.data = r.data.map(toPrize); return r; },
      savePrize: async (row, id) => done(id ? await sb.from("prizes").update(row).eq("id", id) : await sb.from("prizes").insert(row)),
      deletePrize: async id => done(await sb.from("prizes").delete().eq("id", id)),
      applications: async () => done(await sb.from("join_requests").select("*").order("created_at", { ascending: false })),
      deleteApplication: async id => done(await sb.from("join_requests").delete().eq("id", id)),
      staffApplications: async () => done(await sb.from("staff_applications").select("*").order("created_at", { ascending: false })),
      deleteStaffApplication: async id => done(await sb.from("staff_applications").delete().eq("id", id))
    }
  };
})();
