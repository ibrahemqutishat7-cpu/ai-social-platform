import { redirect } from "next/navigation";
import { Sidebar } from "@/components/layout/sidebar";
import { MobileNav } from "@/components/layout/mobile-nav";
import { Topbar } from "@/components/layout/topbar";
import { RightRail } from "@/components/layout/right-rail";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function MainLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: me } = await supabase
    .from("users")
    .select("id,username,avatar_url,bio,ban_until")
    .eq("id", user.id)
    .maybeSingle();

  return (
    <div className="mx-auto flex max-w-[1400px]">
      <Sidebar me={me ?? null} />
      <main className="flex-1 min-w-0">
        <Topbar me={me ?? null} />
        <div className="pb-24 md:pb-10">{children}</div>
      </main>
      <RightRail meId={me?.id ?? null} />
      <MobileNav />
    </div>
  );
}
