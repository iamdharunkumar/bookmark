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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import type { User } from "@supabase/supabase-js";
import { Bookmark, Wifi, Trash2, Loader2, CheckSquare, Square } from "lucide-react";

interface DashboardProps {
  user: User;
}

export function Dashboard({ user }: DashboardProps) {
  const { bookmarks, loading, addBookmark, deleteBookmark, deleteMultipleBookmarks } = useBookmarks();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showBulkDeleteDialog, setShowBulkDeleteDialog] = useState(false);
  const [bulkDeleting, setBulkDeleting] = useState(false);

  const filteredBookmarks = useMemo(() => {
    if (!searchQuery.trim()) return bookmarks;

    const query = searchQuery.toLowerCase();
    return bookmarks.filter(
      (b) =>
        b.title.toLowerCase().includes(query) ||
        b.url.toLowerCase().includes(query)
    );
  }, [bookmarks, searchQuery]);

  const isSelectionMode = selectedIds.length > 0;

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
      setSelectedIds((prev) => prev.filter((x) => x !== id));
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

  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleClearSelection = () => {
    setSelectedIds([]);
  };

  const handleSelectAll = () => {
    if (selectedIds.length === filteredBookmarks.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredBookmarks.map((b) => b.id));
    }
  };

  const handleBulkDelete = async () => {
    setBulkDeleting(true);
    try {
      await deleteMultipleBookmarks(selectedIds);
      toast.success(`${selectedIds.length} bookmarks deleted`, {
        icon: <Bookmark className="h-4 w-4" />,
      });
      setSelectedIds([]);
      setShowBulkDeleteDialog(false);
    } catch (err) {
      toast.error("Failed to delete bookmarks", {
        description: err instanceof Error ? err.message : "Something went wrong",
      });
    } finally {
      setBulkDeleting(false);
    }
  };

  return (
    <div className="min-h-svh bg-background pb-24">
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
            <div className="flex items-center gap-2">
              {bookmarks.length > 0 && (
                <Button
                  variant="ghost"
                  onClick={handleSelectAll}
                  className="h-11 rounded-xl text-sm font-medium gap-2 border border-border/40 hover:bg-muted"
                >
                  {selectedIds.length === filteredBookmarks.length && filteredBookmarks.length > 0 ? (
                    <CheckSquare className="h-4 w-4 text-primary" />
                  ) : (
                    <Square className="h-4 w-4" />
                  )}
                  Select All
                </Button>
              )}
              <AddBookmarkForm onAdd={handleAdd} />
            </div>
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
                isSelected={selectedIds.includes(bookmark.id)}
                onToggleSelect={handleToggleSelect}
                isSelectionMode={isSelectionMode}
              />
            ))}
          </div>
        )}
      </main>

      {/* Floating Bulk Action Bar */}
      {isSelectionMode && (
        <div className="fixed bottom-6 left-1/2 z-50 w-full max-w-lg -translate-x-1/2 px-4 animate-in fade-in slide-in-from-bottom-4 duration-300">
          <div className="flex items-center justify-between gap-4 rounded-2xl border border-border/80 bg-background/95 p-3.5 shadow-2xl backdrop-blur-md dark:border-border/50">
            <div className="flex items-center gap-3">
              <span className="text-sm font-medium px-2 py-1 rounded-lg bg-primary/10 text-primary">
                {selectedIds.length} Selected
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <Button
                variant="ghost"
                size="sm"
                onClick={handleClearSelection}
                className="h-9 rounded-xl text-xs font-semibold px-3 hover:bg-muted"
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                size="sm"
                onClick={() => setShowBulkDeleteDialog(true)}
                className="h-9 rounded-xl text-xs font-semibold gap-1.5 px-3.5 shadow-md shadow-destructive/15 hover:shadow-destructive/25 transition-all duration-200 active:scale-[0.97]"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Delete Confirmation Dialog */}
      <Dialog open={showBulkDeleteDialog} onOpenChange={setShowBulkDeleteDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-heading">
              Delete Bookmarks
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to delete{" "}
              <span className="font-semibold text-foreground">
                {selectedIds.length} bookmarks
              </span>
              ? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="ghost"
              onClick={() => setShowBulkDeleteDialog(false)}
              disabled={bulkDeleting}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleBulkDelete}
              disabled={bulkDeleting}
              className="gap-2"
            >
              {bulkDeleting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                <>
                  <Trash2 className="h-4 w-4" />
                  Delete Bookmarks
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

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
