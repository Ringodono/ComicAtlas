/*
  Backend connection (Supabase). Leave both empty to run in demo mode
  (points saved on the visitor's device only).
  Both values are safe to publish: the anon key only does what the
  row-level-security rules in supabase.sql allow.
*/
const BACKEND = {
  url: "",      // e.g. "https://abcdxyz.supabase.co"
  anonKey: ""   // Project Settings > API > "anon public" key
};
