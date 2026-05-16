import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { ipFromHeaders, rateLimit } from "@/lib/utils/rate-limit";

export const runtime = "nodejs";

const ALLOWED = new Set(["image/png", "image/jpeg", "image/webp", "image/gif"]);
const MAX = 6 * 1024 * 1024; // 6 MB

export async function POST(req: Request) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rl = rateLimit(`upload:${user.id}:${ipFromHeaders(req.headers)}`, {
    capacity: 20,
    refillPerSec: 0.5
  });
  if (!rl.ok)
    return NextResponse.json({ error: "Too many uploads" }, { status: 429 });

  const form = await req.formData();
  const file = form.get("file");
  const bucketName = (form.get("bucket") as string) || "posts";
  if (!(file instanceof File))
    return NextResponse.json({ error: "No file" }, { status: 400 });
  if (file.size > MAX)
    return NextResponse.json({ error: "File too large (max 6 MB)" }, { status: 400 });
  if (!ALLOWED.has(file.type))
    return NextResponse.json({ error: "Unsupported type" }, { status: 400 });
  if (!["posts", "avatars"].includes(bucketName))
    return NextResponse.json({ error: "Invalid bucket" }, { status: 400 });

  const ext = file.type.split("/")[1].replace("jpeg", "jpg");
  const path = `${user.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

  const buffer = Buffer.from(await file.arrayBuffer());
  const { error } = await supabase.storage
    .from(bucketName)
    .upload(path, buffer, { contentType: file.type, upsert: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const { data: pub } = supabase.storage.from(bucketName).getPublicUrl(path);
  return NextResponse.json({ url: pub.publicUrl, path });
}
