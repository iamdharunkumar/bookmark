"use client";

import { useState, useMemo } from "react";
import { useBookmarks } from "@/hooks/use-bookmarks";
import { Header } from "@/components/header";
import { AddBookmarkForm } from "@/components/add-bookmark-form";
import { BookmarkCard } from "@/components/bookmark-card";
import { BookmarkSkeleton } from "@/components/bookmark-skeleton";
import { EmptyState } from "@/components/empty-state";
import { SearchBar } from "@/components/search-bar";
import { Toaster, toast } from "sonner";
import type { User } from "@supabase/supabase-js";
import { Bookmark, Wifi } from "lucide-react";

interface DashboardProps {
  user: User;
}

export function Dashboard({ user }: DashboardProps) {
  const { bookmarks, loading, addBookmark, deleteBookmark } = useBookmarks();
  const [searchQuery, setSearchQuery] = useState("");

  const filteredBookmarks = useMemo(() => {
    if (!searchQuery.trim()) return bookmarks;

    const query = searchQuery.toLowerCase();
    return bookmarks.filter(
      (b) =>
        b.title.toLowerCase().includes(query) ||
        b.url.toLowerCase().includes(query)
    );
  }, [bookmarks, searchQuery]);

  const handleAdd = async (bookmark: Parameters<typeof addBookmark>[0]) => {
    try {
      await addBookmark(bookmark);
      toast.success("Bookmark saved!", {
        description: bookmark.title,
        icon: <Bookmark className="h-4 w-4" />,
      });
    } catch (err) {
      toast.error("Failed to save bookmark", {
        description:
          err instanceof Error ? err.message : "Something went wrong",
      });
      throw err;
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteBookmark(id);
      toast.success("Bookmark deleted", {
        icon: <Bookmark className="h-4 w-4" />,
      });
    } catch (err) {
      toast.error("Failed to delete bookmark", {
        description:
          err instanceof Error ? err.message : "Something went wrong",
      });
      throw err;
    }
  };

  return (
    <div className="min-h-svh bg-background">
      <Header user={user} />

      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        {/* Top section */}
        <div className="mb-8 space-y-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="font-heading text-2xl font-bold tracking-tight sm:text-3xl">
                My Bookmarks
              </h1>
              <div className="mt-1 flex items-center gap-2">
                <p className="text-sm text-muted-foreground">
                  Save and organize your favorite links
                </p>
                <div className="flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-emerald-600 dark:text-emerald-400">
                  <Wifi className="h-3 w-3" />
                  <span className="text-[10px] font-medium uppercase tracking-wider">
                    Live
                  </span>
                </div>
              </div>
            </div>
            <AddBookmarkForm onAdd={handleAdd} />
          </div>

          {/* Search — only show when there are bookmarks */}
          {!loading && bookmarks.length > 0 && (
            <SearchBar
              value={searchQuery}
              onChange={setSearchQuery}
              totalCount={bookmarks.length}
              filteredCount={filteredBookmarks.length}
            />
          )}
        </div>

        {/* Bookmark list */}
        {loading ? (
          <BookmarkSkeleton />
        ) : bookmarks.length === 0 ? (
          <EmptyState />
        ) : filteredBookmarks.length === 0 ? (
          <div className="flex flex-col items-center py-16 text-center">
            <p className="text-muted-foreground">
              No bookmarks match{" "}
              <span className="font-medium text-foreground">
                &ldquo;{searchQuery}&rdquo;
              </span>
            </p>
            <button
              onClick={() => setSearchQuery("")}
              className="mt-2 text-sm text-primary hover:underline"
            >
              Clear search
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            {filteredBookmarks.map((bookmark, index) => (
              <BookmarkCard
                key={bookmark.id}
                bookmark={bookmark}
                onDelete={handleDelete}
                index={index}
              />
            ))}
          </div>
        )}
      </main>

      <Toaster
        position="bottom-right"
        toastOptions={{
          className:
            "!bg-card !text-card-foreground !border-border/50 !shadow-xl",
        }}
      />
    </div>
  );
}
