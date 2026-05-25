# Markly — Smart Bookmark Manager

A production-ready smart bookmark manager built with **Next.js 16 (App Router)**, **Supabase**, and **Tailwind CSS**. Save, organize, and manage your bookmarks with real-time sync across tabs — all behind Google authentication.

🔗 **Live URL**: [Your Vercel Deployment URL]

---

## ✨ Features

- **Google OAuth Login** — Seamless sign-in with Google. No email/password.
- **Add Bookmarks** — Save any URL with auto-favicon fetching and validation in a beautiful Dialog modal.
- **Private Bookmarks** — Each user's bookmarks are private, enforced by Supabase Row Level Security (RLS).
- **Real-Time Sync** — Bookmarks update instantly across all open tabs via Supabase Realtime.
- **Delete with Confirmation** — A dialog prevents accidental bookmark deletions.
- **Multi-Select Bulk Delete (Bonus Feature)** — Select multiple bookmarks at once with a premium glassmorphic selection toolbar and batch-delete them with a single confirmation prompt.
- **Search & Filter (Bonus Feature)** — Instantly search bookmarks by title or URL.
- **Polished UI** — Dark mode, loading skeletons, empty states, CSS transitions, and responsive design.

---

## 🛠 Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16 with App Router |
| Backend / Auth | Supabase (Auth, PostgreSQL, Realtime) |
| Styling | Tailwind CSS 4 + shadcn/ui |
| Animations | Framer Motion |
| Notifications | Sonner |
| Deployment | Vercel |

---

## 🔐 Supabase Auth & Row Level Security (RLS)

### Authentication Setup

Google OAuth is configured in Supabase Dashboard under **Authentication > Providers > Google**. The flow:

1. User clicks "Continue with Google" → Supabase redirects to Google consent screen
2. Google redirects back to `/auth/callback` with an authorization code
3. The callback route exchanges the code for a session using `supabase.auth.exchangeCodeForSession()`
4. Session is stored in cookies via `@supabase/ssr` for server-side rendering compatibility
5. Middleware (`middleware.ts`) refreshes tokens on every request and protects routes

### Row Level Security Policies

RLS is enabled on the `bookmarks` table with these policies — ensuring data isolation **at the database level**:

```sql
-- Enable RLS on the bookmarks table
ALTER TABLE bookmarks ENABLE ROW LEVEL SECURITY;

-- Policy: Users can only SELECT their own bookmarks
CREATE POLICY "Users can view their own bookmarks"
  ON bookmarks FOR SELECT
  USING (auth.uid() = user_id);

-- Policy: Users can only INSERT bookmarks for themselves
CREATE POLICY "Users can insert their own bookmarks"
  ON bookmarks FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Policy: Users can only DELETE their own bookmarks
CREATE POLICY "Users can delete their own bookmarks"
  ON bookmarks FOR DELETE
  USING (auth.uid() = user_id);

-- Policy: Users can only UPDATE their own bookmarks
CREATE POLICY "Users can update their own bookmarks"
  ON bookmarks FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
```

**Why these policies are correct:**
- `auth.uid()` returns the authenticated user's ID from the JWT token — this cannot be spoofed
- `USING` clause filters which rows the user can see/modify
- `WITH CHECK` clause ensures users can only insert/update rows where `user_id` matches their auth ID
- Even if a malicious frontend tried to read another user's data, the database would return nothing
- These policies are enforced at the PostgreSQL level, not in application code

### Database Schema

```sql
CREATE TABLE bookmarks (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  url TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  favicon_url TEXT,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- Index for fast lookups by user
CREATE INDEX idx_bookmarks_user_id ON bookmarks(user_id);

-- Index for ordering by creation date
CREATE INDEX idx_bookmarks_created_at ON bookmarks(created_at DESC);
```

---

## ⚡ Real-Time Sync Implementation

### How It Works

Real-time sync uses **Supabase Realtime's Postgres Changes** feature, which listens to PostgreSQL's Write-Ahead Log (WAL) for changes.

The implementation is in `hooks/use-bookmarks.ts`:

```typescript
const channel = supabase
  .channel("bookmarks-realtime")
  .on("postgres_changes", { event: "INSERT", schema: "public", table: "bookmarks" }, (payload) => {
    setBookmarks((prev) => {
      if (prev.some((b) => b.id === payload.new.id)) return prev; // Prevent duplicates
      return [payload.new as Bookmark, ...prev];
    });
  })
  .on("postgres_changes", { event: "DELETE", schema: "public", table: "bookmarks" }, (payload) => {
    setBookmarks((prev) => prev.filter((b) => b.id !== payload.old.id));
  })
  .on("postgres_changes", { event: "UPDATE", schema: "public", table: "bookmarks" }, (payload) => {
    setBookmarks((prev) =>
      prev.map((b) => (b.id === payload.new.id ? payload.new as Bookmark : b))
    );
  })
  .subscribe();
```

### Key Implementation Details

1. **Three event listeners**: Separate handlers for INSERT, DELETE, and UPDATE events
2. **Duplicate prevention**: The INSERT handler checks if a bookmark with that ID already exists (since the local insert also updates state)
3. **Subscription cleanup**: The channel reference is stored in a `useRef` and properly cleaned up on component unmount:
   ```typescript
   return () => {
     if (channelRef.current) {
       supabase.removeChannel(channelRef.current);
     }
   };
   ```
4. **Works across tabs**: When Tab A adds a bookmark, Tab B receives the Realtime event and updates its local state — no page refresh needed

### Enabling Realtime in Supabase

In the Supabase Dashboard:
1. Go to **Database > Replication**
2. Enable the `bookmarks` table for Realtime
3. Ensure `supabase_realtime` role has SELECT permissions on the table

---

## 🎁 Bonus Feature: Search & Filter

### What it is
A real-time search bar that lets users instantly filter their bookmarks by title or URL as they type.

### Why I chose it
As someone's bookmark collection grows, finding a specific link becomes a pain. Search transforms the app from a "dumping ground" into a genuinely useful tool you'd reach for daily. It's a small addition with a huge impact on usability — the kind of feature you'd miss instantly if it were removed.

### How it works
- The search bar appears once bookmarks exist (no clutter for new users)
- Filtering is done client-side with `useMemo` for instant results
- Shows a live count (e.g., "3/12") so users know how many results match
- Animated clear button and "no results" state with a "clear search" shortcut
- Bookmarks are also auto-enriched with favicons via Google's Favicon API

---

## 🐛 Problems & Solutions

### 1. Realtime Duplicate Entries
**Problem**: When adding a bookmark, the optimistic local state update and the Realtime INSERT event both fired, causing duplicate cards.
**Solution**: Added a duplicate check in the INSERT handler: `if (prev.some((b) => b.id === payload.new.id)) return prev;`

### 2. Auth Session in Server Components
**Problem**: Next.js App Router server components can't use browser cookies directly.
**Solution**: Used `@supabase/ssr` which provides separate client/server Supabase instances. The server client reads cookies via `next/headers`, while the browser client uses `createBrowserClient`.

### 3. Middleware Token Refresh
**Problem**: Auth tokens expire, causing unexpected logouts.
**Solution**: The middleware calls `supabase.auth.getUser()` on every request, which automatically refreshes expired tokens via the cookie store.

---

## 🚀 What I'd Improve With More Time

1. **Drag-and-drop reordering** — Let users organize bookmarks in a custom order using something like `@dnd-kit`
2. **Folders / Tags** — Group bookmarks into collections with color-coded tags
3. **Browser extension** — A Chrome extension that lets you save the current page with one click
4. **Auto-fetch page metadata** — Use a server-side API to scrape the `<title>` and `<meta description>` from the URL, so users don't have to type the title manually
5. **Bulk operations** — Select multiple bookmarks to delete or move to a folder at once

---

## 🏗 Local Development Setup

### Prerequisites
- Node.js 18+
- A Supabase project

### Steps

1. **Clone the repo**
   ```bash
   git clone <your-repo-url>
   cd bookmark
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up Supabase**
   - Create a new project at [supabase.com](https://supabase.com)
   - Run the SQL from the "Database Schema" section above in the SQL editor
   - Run the RLS policies SQL
   - Enable Google OAuth in Authentication > Providers
   - Enable Realtime for the `bookmarks` table in Database > Replication

4. **Configure environment variables**
   ```bash
   cp .env.local.example .env.local
   ```
   Fill in your Supabase URL and anon key.

5. **Configure Google OAuth**
   - Go to [Google Cloud Console](https://console.cloud.google.com)
   - Create OAuth 2.0 credentials
   - Add `https://<your-supabase-ref>.supabase.co/auth/v1/callback` as an authorized redirect URI
   - Copy the Client ID and Client Secret to Supabase Dashboard > Auth > Google

6. **Run the dev server**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000)

---

## 📦 Deployment (Vercel)

1. Push your code to GitHub
2. Import the repo in [Vercel](https://vercel.com)
3. Add environment variables:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Deploy!
5. Add your Vercel URL to:
   - Supabase Dashboard > Auth > URL Configuration > Site URL
   - Supabase Dashboard > Auth > URL Configuration > Redirect URLs
   - Google Cloud Console > OAuth credentials > Authorized redirect URIs

---

Built with ❤️ using Next.js, Supabase, and Tailwind CSS.
