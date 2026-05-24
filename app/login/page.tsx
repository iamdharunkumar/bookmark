import type { Metadata } from "next"
import { Suspense } from "react"
import { LoginClient } from "./login-client"

export const metadata: Metadata = {
  title: "Sign In — Markly",
  description:
    "Sign in to Markly with your Google account to save, organize, and manage your bookmarks with real-time sync.",
}

function LoginFallback() {
  return (
    <div className="flex min-h-svh items-center justify-center bg-background">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary/30 border-t-primary" />
    </div>
  )
}

export default function LoginPage() {
  return (
    <Suspense fallback={<LoginFallback />}>
      <LoginClient />
    </Suspense>
  )
}
