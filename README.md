# SociAI — AI-Powered Social Network

A modern, production-ready social platform that blends the best of **Instagram, Threads, Reddit, and X**, supercharged with built-in **AI assistance** (rewrite, captions, bios, grammar, summarization, smart suggestions) and an **automatic AI moderation system** that bans toxic accounts for 30 days.

Built with **Next.js 15 (App Router) · TypeScript · Tailwind · Framer Motion · React Query · Zustand · Supabase · Groq**.

![SociAI](https://img.shields.io/badge/Next.js-15-black) ![Supabase](https://img.shields.io/badge/Supabase-RLS-3FCF8E) ![Groq](https://img.shields.io/badge/Groq-AI-orange) ![Vercel](https://img.shields.io/badge/Vercel-ready-black)

---

## ✨ Features

| Area | Capability |
|------|------------|
| **Auth** | Google OAuth via Supabase · auto-create profile · protected routes · auto-login persistence |
| **Profiles** | Avatar upload · editable bio · followers/following counts · username with **7-day cooldown** (DB-enforced) |
| **Posts** | Text · image · text+image · edit · delete · 2000 char limit |
| **Feed** | Infinite scroll · For-you / Following tabs · realtime new-post updates |
| **Interactions** | Like (optimistic) · comments + nested replies · bookmarks · share · report |
| **Notifications** | Realtime in-app notifications for like / comment / reply / follow |
| **Explore** | Trending (last 7 days) · people search · AI-personalized recommendations |
| **AI Assistant** | Improve · Professional · Casual · Fix grammar · Generate caption · Generate bio · Summarize post · Smart in-line suggestions while typing |
| **Moderation** | Every post / comment scored 0–1 by Groq. ≥ 0.7 → blocked · ≥ 0.92 → **auto-ban for 30 days** · all logged in `moderation_logs` |
| **UX** | Dark mode (default) · Tailwind + Framer · skeleton loaders · empty states · toast notifications · responsive mobile-first |
| **Security** | All AI keys server-side · RLS on every table · rate-limited API routes · upload validation · sanitized input · DB-level username cooldown |

---

## 🚀 Quick start

### 1. Clone & install
```bash
npm install --legacy-peer-deps
```

### 2. Configure environment
Copy `.env.example` to `.env.local` and fill in:
```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...
GROQ_API_KEY=gsk_...
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

### 3. Set up Supabase

1. Create a project at <https://supabase.com>.
2. **Authentication → Providers → Google** → enable, paste OAuth client/secret, and add the redirect URL  
   `https://YOUR-PROJECT.supabase.co/auth/v1/callback`.
3. **SQL Editor** → paste the entire content of `supabase/migrations/0001_init.sql` and run it.  
   It creates all tables, triggers, RLS policies, storage buckets, and realtime publication.
4. **Authentication → URL Configuration** → set Site URL to your domain (`http://localhost:3000` for dev) and add it to allowed redirect URLs (along with `<URL>/auth/callback`).

### 4. Get a Groq API key
<https://console.groq.com/keys> — paste it into `GROQ_API_KEY`.  
Default model is `llama-3.1-8b-instant` (fast & cheap). Override with `GROQ_MODEL`.

### 5. Run
```bash
npm run dev
```
Open <http://localhost:3000> and sign in with Google.

---

## 🚢 Deploy to Vercel

1. Push this repo to GitHub.
2. Import into Vercel.
3. Add the four environment variables in **Project Settings → Environment Variables**.
4. Set **Install Command** to `npm install --legacy-peer-deps` (already in `vercel.json`).
5. After the first deploy, update Supabase **Site URL** & **Redirect URLs** to your Vercel domain (`https://your-app.vercel.app` and `https://your-app.vercel.app/auth/callback`).
6. Done.

---

## 🧱 Project structure

```
sociai/
├─ src/
│  ├─ app/
│  │  ├─ (main)/              ← protected routes share a sidebar layout
│  │  │   ├─ feed/            ← For-you / Following infinite feed
│  │  │   ├─ explore/         ← trending · people · AI for-you
│  │  │   ├─ notifications/
│  │  │   ├─ bookmarks/
│  │  │   ├─ compose/
│  │  │   ├─ post/[id]/       ← post detail + comments + replies
│  │  │   ├─ profile/[username]/
│  │  │   └─ settings/
│  │  ├─ api/
│  │  │   ├─ ai/{rewrite,caption,bio,grammar,summarize,suggest}/
│  │  │   ├─ moderate/        ← Groq toxicity classifier + auto-ban
│  │  │   ├─ upload/          ← validated server-side image upload
│  │  │   └─ recommend/       ← AI keyword extraction → personalised feed
│  │  ├─ auth/callback/       ← Supabase OAuth code exchange
│  │  ├─ login/
│  │  └─ layout.tsx · page.tsx · error.tsx · not-found.tsx
│  ├─ components/
│  │  ├─ ui/         ← Button · Input · Avatar · Skeleton · Modal · Dropdown · EmptyState · Textarea
│  │  ├─ layout/     ← Sidebar · Topbar · MobileNav · RightRail
│  │  ├─ feed/       ← Composer · FeedList
│  │  ├─ post/       ← PostCard · CommentThread · EditPostModal
│  │  ├─ profile/    ← ProfilePosts · FollowButton
│  │  └─ ai/         ← AIAssistant · SmartSuggestions
│  ├─ hooks/         ← useCurrentUser · useFeed · useToggleLike · useToggleBookmark · useFollow · useDebounce
│  ├─ lib/
│  │  ├─ supabase/   ← client · server · admin · middleware
│  │  ├─ ai/         ← Groq client + prompts
│  │  └─ utils/      ← cn · time · sanitize · rate-limit
│  ├─ store/         ← Zustand (theme persistence)
│  ├─ types/         ← Database row & enriched types
│  └─ middleware.ts  ← session refresh + route protection
├─ supabase/migrations/0001_init.sql   ← full schema · triggers · RLS · buckets · realtime
└─ public/favicon.svg
```

---

## 🛡️ Security highlights

- **Row Level Security** on every public table.
- `users` cannot be updated by anyone except `auth.uid() = id`.
- Posts/comments cannot be inserted while `ban_until > now()` (enforced in RLS).
- **Username 7-day cooldown** is enforced by a database trigger — even a malicious client can't bypass it.
- All Groq calls go through **server-side route handlers** that:
  - Require an authenticated session.
  - Apply per-user + per-IP **token-bucket rate limiting**.
  - Sanitize and length-clamp every input.
- Image uploads go through `/api/upload`, which validates MIME type, file size (≤ 6 MB), and bucket name — and writes under `<user-id>/...` so storage policies block cross-user writes.
- The **service-role key is never exposed**: it is only used inside `lib/supabase/admin.ts` for moderation logging and bans.

---

## 🤖 AI moderation policy

| Toxicity score | Action |
|---|---|
| `< 0.4`  | none |
| `0.4 – 0.7` | warned (logged) |
| `0.7 – 0.92` | post/comment **blocked** |
| `≥ 0.92` | post/comment blocked **+ user banned for 30 days** (`ban_until` set) |

All decisions are stored in `moderation_logs` (service-role only).

---

## 📜 License
MIT — do whatever you want, but a star ⭐ is appreciated.
