"use client"

import { useState, useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import type { BookmarkInsert } from "@/lib/types"
import { Plus, Link2, Type, Loader2, Check } from "lucide-react"

interface AddBookmarkFormProps {
  onAdd: (bookmark: BookmarkInsert) => Promise<unknown>
}

function isValidUrl(string: string): boolean {
  try {
    const url = new URL(string)
    return url.protocol === "http:" || url.protocol === "https:"
  } catch {
    return false
  }
}

function normalizeUrl(url: string): string {
  if (!url.startsWith("http://") && !url.startsWith("https://")) {
    return `https://${url}`
  }
  return url
}

export function AddBookmarkForm({ onAdd }: AddBookmarkFormProps) {
  const [open, setOpen] = useState(false)
  const [url, setUrl] = useState("")
  const [title, setTitle] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const urlInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (open) {
      // Small delay to ensure dialog has rendered
      setTimeout(() => urlInputRef.current?.focus(), 100)
    }
  }, [open])

  const resetForm = () => {
    setUrl("")
    setTitle("")
    setError(null)
    setSuccess(false)
    setLoading(false)
  }

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      resetForm()
    }
    setOpen(nextOpen)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    const normalizedUrl = normalizeUrl(url.trim())

    if (!normalizedUrl || normalizedUrl === "https://") {
      setError("URL is required")
      return
    }

    if (!isValidUrl(normalizedUrl)) {
      setError("Please enter a valid URL (e.g., https://example.com)")
      return
    }

    if (!title.trim()) {
      setError("Title is required")
      return
    }

    setLoading(true)

    try {
      let faviconUrl: string | null = null
      try {
        const urlObj = new URL(normalizedUrl)
        faviconUrl = `https://www.google.com/s2/favicons?domain=${urlObj.hostname}&sz=64`
      } catch {
        // Ignore favicon extraction errors
      }

      await onAdd({
        url: normalizedUrl,
        title: title.trim(),
        favicon_url: faviconUrl,
      })

      setSuccess(true)
      setTimeout(() => {
        resetForm()
        setOpen(false)
      }, 600)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to add bookmark"
      )
      setLoading(false)
    }
  }

  return (
    <>
      <Button
        id="add-bookmark-trigger"
        onClick={() => setOpen(true)}
        className="group h-11 gap-2 rounded-xl px-5 text-sm font-medium shadow-lg shadow-primary/20 transition-all duration-200 hover:scale-[1.03] hover:shadow-xl hover:shadow-primary/30 active:scale-[0.97]"
      >
        <Plus className="h-4 w-4 transition-transform group-hover:rotate-90" />
        Add Bookmark
      </Button>

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-heading">New Bookmark</DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-3">
              <div className="relative">
                <Link2 className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="bookmark-url-input"
                  ref={urlInputRef}
                  type="text"
                  placeholder="https://example.com"
                  value={url}
                  onChange={(e) => {
                    setUrl(e.target.value)
                    setError(null)
                  }}
                  className="h-11 rounded-xl pl-10 text-sm"
                  disabled={loading || success}
                />
              </div>

              <div className="relative">
                <Type className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="bookmark-title-input"
                  type="text"
                  placeholder="Bookmark title"
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value)
                    setError(null)
                  }}
                  className="h-11 rounded-xl pl-10 text-sm"
                  disabled={loading || success}
                />
              </div>
            </div>

            {error && (
              <p className="text-sm text-destructive">{error}</p>
            )}

            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                id="cancel-bookmark-button"
                type="button"
                variant="ghost"
                onClick={() => handleOpenChange(false)}
                disabled={loading}
              >
                Cancel
              </Button>
              <Button
                id="save-bookmark-button"
                type="submit"
                disabled={loading || success}
                className="gap-2"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : success ? (
                  <>
                    <Check className="h-4 w-4" />
                    Saved!
                  </>
                ) : (
                  <>
                    <Plus className="h-4 w-4" />
                    Save Bookmark
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}
