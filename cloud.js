/* Thin wrapper around Supabase. script.js only talks to `Cloud`. */
const Cloud = (() => {
  const enabled = !!(BACKEND.url && BACKEND.anonKey && window.supabase);
  const sb = enabled ? window.supabase.createClient(BACKEND.url, BACKEND.anonKey) : null;
  const home = location.origin + location.pathname;   // where email links send people back to
  const fail = e => ({ ok: false, reason: "error", message: e?.message || "Something went wrong" });

  return {
    enabled,
    onAuth: cb => sb.auth.onAuthStateChange((ev, session) => cb(session, ev)),
    async session() { return (await sb.auth.getSession()).data.session; },

    async signUp(email, password, name) {
      const { data, error } = await sb.auth.signUp({ email, password, options: { data: { display_name: name }, emailRedirectTo: home } });
      return error ? fail(error) : { ok: true, needsConfirm: !data.session };
    },
    async signIn(email, password) {
      const { error } = await sb.auth.signInWithPassword({ email, password });
      return error ? fail(error) : { ok: true };
    },
    signOut: () => sb.auth.signOut(),
    async sendReset(email) {
      const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: home });
      return error ? fail(error) : { ok: true };
    },
    async setPassword(password) {
      const { error } = await sb.auth.updateUser({ password });
      return error ? fail(error) : { ok: true };
    },

    async account() {
      const [p, pts] = await Promise.all([
        sb.from("profiles").select("display_name").maybeSingle(),
        sb.rpc("my_points")
      ]);
      return { name: p.data?.display_name || "", points: pts.data ?? 0 };
    },
    async prizes() {
      const { data } = await sb.from("prizes").select("id,icon,name_en,name_tr,cost").order("cost");
      return (data || []).map(r => ({ id: r.id, icon: r.icon, cost: r.cost, name: { en: r.name_en, tr: r.name_tr } }));
    },
    async claim(code) {
      const { data, error } = await sb.rpc("claim_code", { p_code: code });
      return error ? fail(error) : data;
    },
    async redeem(prizeId) {
      const { data, error } = await sb.rpc("redeem_prize", { p_prize_id: prizeId });
      return error ? fail(error) : data;
    },
    async apply(f) {
      const { error } = await sb.from("join_requests").insert(f);
      return error ? fail(error) : { ok: true };
    }
  };
})();
