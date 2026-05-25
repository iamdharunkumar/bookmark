"use client"

import { useEffect, useState, useCallback, useRef } from "react"
import { createClient } from "@/lib/supabase/client"
import type { Bookmark, BookmarkInsert } from "@/lib/types"
import type { RealtimeChannel } from "@supabase/supabase-js"

export function useBookmarks() {
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const channelRef = useRef<RealtimeChannel | null>(null)
  const supabaseRef = useRef(createClient())

  // Fetch all bookmarks for the current user
  const fetchBookmarks = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)

      const { data, error: fetchError } = await supabaseRef.current
        .from("bookmarks")
        .select("*")
        .order("created_at", { ascending: false })

      if (fetchError) throw fetchError
      setBookmarks(data || [])
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to fetch bookmarks"
      )
    } finally {
      setLoading(false)
    }
  }, [])

  // Add a new bookmark — insert then update state from server response
  const addBookmark = useCallback(async (bookmark: BookmarkInsert) => {
    const {
      data: { user },
    } = await supabaseRef.current.auth.getUser()

    if (!user) throw new Error("Not authenticated")

    const { data, error: insertError } = await supabaseRef.current
      .from("bookmarks")
      .insert({
        ...bookmark,
        user_id: user.id,
      })
      .select()
      .single()

    if (insertError) throw insertError

    // Add the real bookmark to state — prepend since we sort by newest first
    setBookmarks((prev) => {
      // Guard against duplicates (if Realtime already added it)
      if (prev.some((b) => b.id === data.id)) return prev
      return [data, ...prev]
    })

    return data
  }, [])

  // Delete a bookmark — remove from DB then update state
  const deleteBookmark = useCallback(async (id: string) => {
    const { error: deleteError } = await supabaseRef.current
      .from("bookmarks")
      .delete()
      .eq("id", id)

    if (deleteError) throw deleteError

    // Remove from state after successful deletion
    setBookmarks((prev) => prev.filter((b) => b.id !== id))
  }, [])

  // Delete multiple bookmarks at once
  const deleteMultipleBookmarks = useCallback(async (ids: string[]) => {
    if (ids.length === 0) return

    const { error: deleteError } = await supabaseRef.current
      .from("bookmarks")
      .delete()
      .in("id", ids)

    if (deleteError) throw deleteError

    // Remove all deleted bookmarks from state
    const idSet = new Set(ids)
    setBookmarks((prev) => prev.filter((b) => !idSet.has(b.id)))
  }, [])

  // Set up realtime subscription for cross-tab sync
  useEffect(() => {
    fetchBookmarks()

    const channel = supabaseRef.current
      .channel("bookmarks-realtime")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "bookmarks" },
        (payload) => {
          setBookmarks((prev) => {
            if (prev.some((b) => b.id === payload.new.id)) return prev
            return [payload.new as Bookmark, ...prev]
          })
        }
      )
      .on(
        "postgres_changes",
        { event: "DELETE", schema: "public", table: "bookmarks" },
        (payload) => {
          setBookmarks((prev) =>
            prev.filter((b) => b.id !== payload.old.id)
          )
        }
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "bookmarks" },
        (payload) => {
          setBookmarks((prev) =>
            prev.map((b) =>
              b.id === payload.new.id ? (payload.new as Bookmark) : b
            )
          )
        }
      )
      .subscribe()

    channelRef.current = channel

    return () => {
      if (channelRef.current) {
        supabaseRef.current.removeChannel(channelRef.current)
      }
    }
  }, [fetchBookmarks])

  return {
    bookmarks,
    loading,
    error,
    addBookmark,
    deleteBookmark,
    deleteMultipleBookmarks,
    refetch: fetchBookmarks,
  }
}
