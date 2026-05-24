Published using Google Docs
Report abuseLearn more
Screening Tasks for Fullstack Role
Updated automatically every 5 minutes
Smart Bookmark App

ABSTRABIT

Take-Home Assessment

Fullstack Engineer

Smart Bookmark App

Time Limit: 72 Hours

CONFIDENTIAL — For candidate use only

Before you begin

This is a practical assessment, not a trick test. We’re evaluating your ability to ship a working, well-designed product and explain your decisions — not just get the code to compile.

You may use any tools, AI assistants, or documentation you want. We care about the final working product, the quality of your code, your design sensibility, and your ability to explain what you built.

The Task: Smart Bookmark App

Build and deploy a bookmark manager that lets users save, organize, and manage their bookmarks with real-time sync across tabs — all behind Google authentication.

Core Requirements
Google OAuth Login — User can sign up and log in using Google. No email/password — Google OAuth only. The login flow should feel seamless and professional.
Add Bookmarks — A logged-in user can add a bookmark with a URL and title. The input experience should be clean — proper validation, clear feedback on success.
Private Bookmarks — Bookmarks are private to each user. User A cannot see User B’s bookmarks. This must be enforced at the database level using Supabase Row Level Security (RLS), not just in the frontend.
Real-Time Sync — Bookmark list updates in real-time without page refresh. If you open two tabs and add a bookmark in one, it should appear in the other instantly. Use Supabase Realtime subscriptions.
Delete Bookmarks — User can delete their own bookmarks. Include a confirmation step — accidental deletes are a bad user experience.
Deployed on Vercel — App must be deployed on Vercel with a working live URL. We will test by logging in with our own Google account.
Polished UI — The app must look presentable and well-designed. Clean layout, good typography, proper spacing, loading states, empty states, and responsive behavior.
One Bonus Feature — Add one small feature of your choice that you think makes the app meaningfully better. Explain why you chose it in your README. This is where we see your product sense and initiative.

Tech Stack
Framework

Next.js with App Router (not Pages Router)

Backend / Auth

Supabase — Authentication (Google OAuth), Database (PostgreSQL), and Realtime subscriptions

Styling

Tailwind CSS — use it well, not just default utilities

Deployment

Vercel — must have a working live URL

What to Submit
Live Vercel URL (we will test by logging in with our own Google account)
GitHub repo (public)
A README.md that includes:
How you set up Supabase auth and RLS — explain your Row Level Security policies and why they’re correct
How you implemented real-time sync — what Supabase Realtime features you used and how you handle subscription cleanup
What bonus feature did you add and why you chose it
Problems you ran into and how you solved them
One thing you’d improve if you had more time
A short Loom video (under 5 minutes) walking through your app and code. This is your chance to show us how you think.

Time Limit: 72 Hours

You may use any tools, AI assistants, or documentation you want.

We care about the final working product, the quality of your code, the design quality, and your ability to explain what you built.
