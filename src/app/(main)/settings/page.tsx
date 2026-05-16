"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { Camera, Loader2, LogOut } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { AIAssistant } from "@/components/ai/ai-assistant";
import { createClient } from "@/lib/supabase/client";
import { useCurrentUser } from "@/hooks/use-current-user";
import { isValidUsername } from "@/lib/utils/sanitize";

export default function SettingsPage() {
  const { user, loading } = useCurrentUser();
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [bio, setBio] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [avatar, setAvatar] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (user) {
      setUsername(user.username);
      setBio(user.bio ?? "");
      setAvatar(user.avatar_url);
    }
  }, [user]);

  if (loading || !user) {
    return <div className="p-6 text-sm text-muted-foreground">Loading…</div>;
  }

  const cooldownMs = 7 * 24 * 3600 * 1000;
  const lastChanged = new Date(user.username_last_changed).getTime();
  const remainingMs = Math.max(0, lastChanged + cooldownMs - Date.now());
  const remainingDays = Math.ceil(remainingMs / (24 * 3600 * 1000));
  const canChangeUsername = remainingMs === 0;

  async function uploadAvatar(file: File) {
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) return toast.error("Max 4 MB");
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("bucket", "avatars");
      const r = await fetch("/api/upload", { method: "POST", body: fd });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "Upload failed");
      const supabase = createClient();
      await supabase.from("users").update({ avatar_url: j.url }).eq("id", user!.id);
      setAvatar(j.url);
      toast.success("Avatar updated");
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setUploading(false);
    }
  }

  async function save() {
    setSaving(true);
    try {
      const supabase = createClient();
      const updates: Record<string, unknown> = { bio: bio.slice(0, 280) };

      if (username !== user!.username) {
        if (!isValidUsername(username)) {
          toast.error("3–20 chars, lowercase a–z, 0–9, _ only");
          return;
        }
        if (!canChangeUsername) {
          toast.error(`Username can only be changed once every 7 days. Try again in ${remainingDays} day${remainingDays !== 1 ? "s" : ""}.`);
          return;
        }
        const { data: exists } = await supabase
          .from("users")
          .select("id")
          .eq("username", username)
          .neq("id", user!.id)
          .maybeSingle();
        if (exists) {
          toast.error("Username already taken");
          return;
        }
        updates.username = username;
      }

      const { error } = await supabase.from("users").update(updates).eq("id", user!.id);
      if (error) throw error;
      toast.success("Profile saved");
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setSaving(false);
    }
  }

  async function signOut() {
    await createClient().auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 space-y-6">
      <h1 className="text-2xl font-bold">Settings</h1>

      <section className="rounded-2xl border border-border bg-card p-5 space-y-5">
        <h2 className="font-semibold">Profile</h2>

        <div className="flex items-center gap-4">
          <div className="relative">
            <Avatar src={avatar} name={username} size={84} />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="absolute -bottom-1 -right-1 grid place-items-center size-8 rounded-full bg-gradient-brand text-white shadow"
            >
              {uploading ? <Loader2 className="size-4 animate-spin" /> : <Camera className="size-4" />}
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              hidden
              onChange={(e) => e.target.files?.[0] && uploadAvatar(e.target.files[0])}
            />
          </div>
          <div className="text-sm text-muted-foreground">PNG, JPG or WEBP. Max 4 MB.</div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Username
          </label>
          <Input
            value={username}
            onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""))}
            disabled={!canChangeUsername}
          />
          <p className="text-xs text-muted-foreground">
            {canChangeUsername
              ? "You can change your username now. After this, you must wait 7 days."
              : `You can change your username again in ${remainingDays} day${remainingDays !== 1 ? "s" : ""}.`}
          </p>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Bio
            </label>
            <AIAssistant text={bio} onApply={(t) => setBio(t)} variant="bio" />
          </div>
          <Textarea
            value={bio}
            onChange={(e) => setBio(e.target.value.slice(0, 280))}
            rows={3}
            placeholder="A short description about yourself…"
          />
          <div className="text-right text-xs text-muted-foreground">{bio.length}/280</div>
        </div>

        <div className="flex justify-end">
          <Button onClick={save} loading={saving}>
            Save changes
          </Button>
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-card p-5">
        <h2 className="font-semibold mb-3">Account</h2>
        <Button variant="danger" onClick={signOut}>
          <LogOut className="size-4" /> Sign out
        </Button>
      </section>
    </div>
  );
}
