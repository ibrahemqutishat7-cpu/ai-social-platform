import { createClient } from "@supabase/supabase-js";

/** Server-side admin client. Bypasses RLS — never import from client code. */
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  if (!url || !key) throw new Error("Missing Supabase admin env vars");
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false }
  });
}
