# Markly — Smart Bookmark Manager

A production-ready, high-performance smart bookmark manager built with **Next.js 16 (App Router)**, **Supabase (Auth, RLS, Realtime)**, and **Tailwind CSS 4**. Save, organize, and manage your bookmarks with real-time sync across tabs — all secured by enterprise-grade Google OAuth.

🔗 **Production URL**: `https://markly-chi.vercel.app/`

---

## ✨ Features

- **Google OAuth Only** — Secure, passwordless sign-in with Google.
- **Add Bookmarks** — Add any URL with auto-favicon extraction and instant inputs inside a beautiful Dialog modal.
- **Private Bookmarks** — Strict user data isolation enforced at the database layer.
- **Real-Time Sync** — Bookmarks update instantly across all open browser tabs via WebSockets.
- **Delete with Confirmation** — A dialog prevents accidental bookmark deletions.
- **Multi-Select Bulk Delete (Bonus Feature)** — Select multiple bookmarks at once using a premium glassmorphic bottom toolbar and delete them in a single batch with a confirmation dialog.
- **Search & Filter (Bonus Feature)** — Instant client-side search by title or URL with zero latency.
- **Polished UI** — Curated dark mode, loading skeletons, responsive layouts, and smooth CSS staggered animations.

---

## 🛠 Tech Stack

| Layer            | Technology                       | Rationale                                                                        |
| ---------------- | -------------------------------- | -------------------------------------------------------------------------------- |
| **Framework**    | Next.js 16 (App Router)          | Server-side rendering (SSR), Turbopack compilation, and modern routing features. |
| **Backend**      | Supabase                         | Instant Postgres database, Auth provider, and server-less Realtime triggers.     |
| **Styling**      | Tailwind CSS 4 + Radix/base-ui   | High-speed CSS utility engine coupled with highly accessible UI primitives.      |
| **State & Sync** | Custom `useBookmarks` React Hook | Encapsulated real-time subscriptions, state logic, and backend mutations.        |
| **Deployment**   | Vercel                           | Automatic deployments, instant edge functions, and global caching.               |

---

## 🔐 Supabase Auth & Row Level Security (RLS)

### Authentication Flow

We chose **Google OAuth** as the sole authentication provider to simplify user onboarding and keep credentials secure:

```mermaid
sequenceDiagram
    participant User as Browser Client
    participant App as Next.js Server
    participant Supabase as Supabase Auth
    participant Google as Google OAuth

    User->>App: Click "Continue with Google"
    App->>Supabase: Request signInWithOAuth(provider: 'google')
    Supabase->>Google: Redirect to consent screen
    Google-->>User: Show Sign In Screen
    User->>Google: Authenticate
    Google-->>Supabase: Send authorization code
    Supabase-->>App: Redirect to `/auth/callback?code=...`
    App->>Supabase: Exchange code for Session (Cookie store)
    App-->>User: Access `/` Dashboard
```

> [!IMPORTANT]
> Authentication is completely secure. We use `@supabase/ssr` to store access and refresh tokens in server-side, encrypted cookies (`httpOnly`). The Next.js `middleware.ts` runs on every request, verifying the session via `supabase.auth.getUser()` and refreshing the tokens on the fly. Unauthenticated users are strictly blocked and redirected to `/login`.

### Row Level Security (RLS) Policies

Data privacy is enforced **at the database level** rather than in the application layer. Even if our frontend code was compromised, malicious users cannot read or write other users' bookmarks.

We enabled Row Level Security on the `bookmarks` table with four strict policies:

```sql
-- 1. Enable RLS
ALTER TABLE bookmarks ENABLE ROW LEVEL SECURITY;

-- 2. SELECT Policy: Users can only see their own bookmarks
CREATE POLICY "Users can view their own bookmarks"
  ON bookmarks FOR SELECT
  USING (auth.uid() = user_id);

-- 3. INSERT Policy: Users can only write bookmarks where user_id matches their own ID
CREATE POLICY "Users can insert their own bookmarks"
  ON bookmarks FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- 4. DELETE Policy: Users can only delete their own bookmarks
CREATE POLICY "Users can delete their own bookmarks"
  ON bookmarks FOR DELETE
  USING (auth.uid() = user_id);

-- 5. UPDATE Policy: Users can only modify their own bookmarks
CREATE POLICY "Users can update their own bookmarks"
  ON bookmarks FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
```

#### Why these policies are mathematically correct and secure:

1. **Unforgeable Identity**: `auth.uid()` extracts the user ID directly from the validated JWT token signed by Supabase Auth. It cannot be altered or spoofed by the client.
2. **Strict Scoping**: The `USING` clause acts as an automatic query filter. If User A runs `SELECT * FROM bookmarks`, Postgres automatically appends `AND user_id = auth.uid()`, returning only User A's rows.
3. **Data Integrity Checks**: The `WITH CHECK` clause blocks any attempt to insert or update a bookmark with another user's `user_id`. Any such attempt throws a database violation error.

---

## ⚡ Real-Time Sync Implementation

### Supabase Realtime Channels

We implemented real-time sync using **Supabase Realtime** (`postgres_changes` events), which listens to PostgreSQL's replication log (WAL) and broadcasts updates over WebSockets.

```mermaid
graph TD
    UserA[User Tab A] -->|Mutation| DB[(PostgreSQL)]
    DB -->|Replication Log WAL| SupabaseRealtime[Supabase Realtime Engine]
    SupabaseRealtime -->|WebSocket Broadcast| UserB[User Tab B]
    UserB -->|Reactive State Update| UI[UI Syncs Instantly]
```

### Hook Implementation (`hooks/use-bookmarks.ts`)

The synchronization logic is entirely contained within the custom `useBookmarks` hook:

```typescript
useEffect(() => {
  fetchBookmarks();

  const channel = supabaseRef.current
    .channel("bookmarks-realtime")
    .on(
      "postgres_changes",
      { event: "INSERT", schema: "public", table: "bookmarks" },
      (payload) => {
        setBookmarks((prev) => {
          // Avoid duplicate appends if already added via local API confirmation
          if (prev.some((b) => b.id === payload.new.id)) return prev;
          return [payload.new as Bookmark, ...prev];
        });
      }
    )
    .on(
      "postgres_changes",
      { event: "DELETE", schema: "public", table: "bookmarks" },
      (payload) => {
        setBookmarks((prev) => prev.filter((b) => b.id !== payload.old.id));
      }
    )
    .on(
      "postgres_changes",
      { event: "UPDATE", schema: "public", table: "bookmarks" },
      (payload) => {
        setBookmarks((prev) =>
          prev.map((b) => (b.id === payload.new.id ? (payload.new as Bookmark) : b))
        );
      }
    )
    .subscribe();

  channelRef.current = channel;

  // Cleanup Subscription
  return () => {
    if (channelRef.current) {
      supabaseRef.current.removeChannel(channelRef.current);
    }
  };
}, [fetchBookmarks]);
```

> [!TIP]
> **Subscription Cleanup**: When the component unmounts (e.g., logging out or closing the page), `supabase.removeChannel(channelRef.current)` is invoked. This immediately closes the WebSocket socket listener, preventing memory leaks, socket congestion, and unnecessary subscription billable hours.

---

## 🎁 Bonus Feature: Multi-Select Bulk Delete

### Why I chose it

While single-delete confirmation works fine, managing real bookmark collections requires robust tools. If a user imports standard bookmarks or wants to clean up old links, deleting 20 items one-by-one is frustrating. **Multi-Select Bulk Delete** brings desktop-class power to the web app:

1. **Circular Checkboxes**: Appear elegantly on the left of each card on desktop hover or mobile press.
2. **Selection Mode Lock**: Clicking any card toggles its selection state instead of opening the website, preventing accidental redirects while batching.
3. **Glassmorphic Toolbar**: A floating glassmorphic bar slides up from the bottom of the viewport listing selection counts, a global Cancel action, and a prominent Delete button.
4. **Batch Confirmation**: Deleting bulk bookmarks requires a single confirmation prompt stating the exact number of bookmarks about to be deleted, maintaining user safety.
5. **Database Efficiency**: Executes a single atomic DELETE mutation using `in("id", ids)` to optimize roundtrip performance.

---

## 🐛 Problems & Solutions

### 1. Next.js 16 SearchParams Prerendering Failure

- **Problem**: Next.js builds failed with a prerendering bailout error: `useSearchParams() should be wrapped in a suspense boundary`.
- **Solution**: Because `useSearchParams()` inside our `login-client.tsx` makes the route dynamically resolved, it cannot be statically rendered. I isolated the client form into a sub-component and wrapped it in a standard `<Suspense>` boundary in `app/login/page.tsx` with a premium loader fallback, allowing successful production compilation.

### 2. Real-Time State Duplication Race Conditions

- **Problem**: When a user added a bookmark in Tab A, the API response returned the newly inserted bookmark, adding it to the state. Almost simultaneously, the Realtime `INSERT` event arrived, adding the exact same bookmark again, causing a visual flash of duplicates.
- **Solution**: Implemented a defensive payload filter inside our Realtime subscription:
  `if (prev.some((b) => b.id === payload.new.id)) return prev;`
  This ensures that if the bookmark has already been appended via the immediate API confirmation, the incoming socket duplicate event is safely ignored.

### 3. Layout Shift Glitches with Active List Re-ordering

- **Problem**: Originally, Framer Motion’s `<AnimatePresence mode="popLayout">` and the `layout` prop on cards caused dramatic layout shifting whenever the list changed, especially during bulk deletion or adding new elements.
- **Solution**: I removed the heavy JS-calculated layout tracking and replaced it with highly optimized **CSS keyframe transitions** using staggered animation delay properties:
  `style={{ animationDelay: `${index \* 50}ms`, animationFillMode: "backwards" }}`
  This delivers buttery-smooth entry animations on initial load and instant, non-jarring state updates when items are added or deleted.

### 4. IME Key undefined uncaught exceptions

- **Problem**: Under certain keyboard layouts or composition inputs (IME), `event.key` on keyboard events can return `undefined`, causing `event.key.toLowerCase()` to crash the theme-provider.
- **Solution**: Added a clean null-guard check: `if (!event.key || event.key.toLowerCase() !== "d") return;` to prevent runtime failures.

---

## 🚀 Future Roadmap & Improvements

If given an additional 48 hours, I would implement:

- **Server-side URL Parser API**: When a user inputs `https://github.com`, an edge function would scrape the page, parse the `<title>` and `<meta name="description">`, and automatically suggest them in the add-bookmark modal.
- **Tagging & Collections System**: Folders and tags to segment bookmarks.
- **Chrome Extension Companion**: A browser extension to add links to Markly with one click from any tab.

---

## 🏗 Local Setup

1. **Clone & Install**:
   ```bash
   git clone <repo-url> && cd bookmark
   npm install
   ```
2. **Database Setup**: Execute `supabase/schema.sql` in your Supabase SQL Editor.
3. **Replication**: Enable Replication for the `bookmarks` table under **Database > Replication**.
4. **Environment File (`.env.local`)**:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   ```
5. **Run**: `npm run dev`

---

### Video

---

Built with ❤️ using Next.js, Supabase, and Tailwind CSS.
