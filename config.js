/*
  Backend connection (Supabase). Leave both empty to run in demo mode
  (points saved on the visitor's device only).
  Both values are safe to publish: the anon key only does what the
  row-level-security rules in supabase.sql allow.
*/
const BACKEND = {
  url: "https://jeyvewhjyzyvbntoibua.supabase.co",
  anonKey: "sb_publishable_DP7Zk4HFFLz8BvF_PaFE1w_gBqufa0r",  // publishable key, safe to publish
  emailDomain: "st.atlas.edu.tr"   // accounts are stored as <student number>@this (no emails are sent)
};
