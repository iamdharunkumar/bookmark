"use client";

import { useState } from "react";
import type { Bookmark } from "@/lib/types";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  ExternalLink,
  Trash2,
  Globe,
  Clock,
  Loader2,
  Check,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface BookmarkCardProps {
  bookmark: Bookmark;
  onDelete: (id: string) => Promise<void>;
  index: number;
  isSelected?: boolean;
  onToggleSelect?: (id: string) => void;
  isSelectionMode?: boolean;
}

export function BookmarkCard({
  bookmark,
  onDelete,
  index,
  isSelected = false,
  onToggleSelect,
  isSelectionMode = false,
}: BookmarkCardProps) {
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await onDelete(bookmark.id);
      setShowDeleteDialog(false);
    } catch {
      setDeleting(false);
    }
  };

  const hostname = (() => {
    try {
      return new URL(bookmark.url).hostname.replace("www.", "");
    } catch {
      return bookmark.url;
    }
  })();

  const timeAgo = (() => {
    const now = new Date();
    const created = new Date(bookmark.created_at);
    const diffMs = now.getTime() - created.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return created.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
  })();

  const handleCardClick = (e: React.MouseEvent) => {
    if (isSelectionMode) {
      e.preventDefault();
      onToggleSelect?.(bookmark.id);
    }
  };

  return (
    <>
      <div
        className={cn(
          "group relative animate-in fade-in slide-in-from-bottom-2 overflow-hidden rounded-xl border p-4 backdrop-blur-sm transition-all duration-300",
          isSelected
            ? "border-primary bg-primary/5 dark:bg-primary/10 shadow-md shadow-primary/5"
            : "border-border/40 bg-card/60 hover:border-border/80 hover:bg-card/80 hover:shadow-lg hover:shadow-black/5"
        )}
        style={{ animationDelay: `${index * 50}ms`, animationFillMode: "backwards" }}
      >
        <div className="flex items-center gap-3">
          {/* Checkbox for selection */}
          <div
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onToggleSelect?.(bookmark.id);
            }}
            className={cn(
              "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-all cursor-pointer",
              isSelectionMode
                ? "opacity-100 scale-100"
                : "opacity-0 scale-75 group-hover:opacity-100 group-hover:scale-100 focus-within:opacity-100 focus-within:scale-100",
              isSelected
                ? "border-primary bg-primary text-primary-foreground"
                : "border-muted-foreground/30 bg-background hover:border-muted-foreground"
            )}
          >
            {isSelected && <Check className="h-3 w-3 stroke-[3]" />}
          </div>

          <a
            href={bookmark.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={handleCardClick}
            className="flex min-w-0 flex-1 items-start gap-3.5"
            aria-label={`Open ${bookmark.title}`}
          >
            {/* Favicon */}
            <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted/50">
              {bookmark.favicon_url ? (
                <img
                  src={bookmark.favicon_url}
                  alt=""
                  className="h-6 w-6 object-contain"
                  onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    target.style.display = "none";
                    if (target.nextElementSibling) {
                      (target.nextElementSibling as HTMLElement).classList.remove("hidden");
                    }
                  }}
                />
              ) : null}
              <Globe
                className={`h-5 w-5 text-muted-foreground ${bookmark.favicon_url ? "hidden" : ""}`}
              />
            </div>

            {/* Content */}
            <div className="min-w-0 flex-1">
              <h3 className="truncate font-medium leading-snug">
                {bookmark.title}
              </h3>
              <div className="mt-1 flex items-center gap-2">
                <span className="truncate text-sm text-muted-foreground">
                  {hostname}
                </span>
                <span className="text-muted-foreground/30">·</span>
                <span className="flex shrink-0 items-center gap-1 text-xs text-muted-foreground/70">
                  <Clock className="h-3 w-3" />
                  {timeAgo}
                </span>
              </div>
            </div>
          </a>
        </div>

        {/* Action buttons — positioned absolutely, above the card link */}
        {!isSelectionMode && (
          <div className="absolute right-4 top-4 z-10 flex items-center gap-1 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
            <a
              id={`visit-bookmark-${bookmark.id}`}
              href={bookmark.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-primary"
            >
              <ExternalLink className="h-4 w-4" />
              <span className="sr-only">Open bookmark</span>
            </a>
            <Button
              id={`delete-bookmark-${bookmark.id}`}
              variant="ghost"
              size="icon"
              className="h-8 w-8 rounded-lg text-muted-foreground hover:text-destructive"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setShowDeleteDialog(true);
              }}
            >
              <Trash2 className="h-4 w-4" />
              <span className="sr-only">Delete bookmark</span>
            </Button>
          </div>
        )}
      </div>

      {/* Delete Confirmation Dialog */}
      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-heading">
              Delete Bookmark
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to delete{" "}
              <span className="font-medium text-foreground">
                &ldquo;{bookmark.title}&rdquo;
              </span>
              ? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              id="cancel-delete-button"
              variant="ghost"
              onClick={() => setShowDeleteDialog(false)}
              disabled={deleting}
            >
              Cancel
            </Button>
            <Button
              id="confirm-delete-button"
              variant="destructive"
              onClick={handleDelete}
              disabled={deleting}
              className="gap-2"
            >
              {deleting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                <>
                  <Trash2 className="h-4 w-4" />
                  Delete
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
