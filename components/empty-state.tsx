"use client";

import { motion } from "framer-motion";
import { Bookmark, Sparkles } from "lucide-react";

export function EmptyState() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="flex flex-col items-center justify-center py-20"
    >
      <div className="relative mb-6">
        <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-primary/15 to-primary/5">
          <Bookmark className="h-9 w-9 text-primary/70" />
        </div>
        <div className="absolute -right-1 -top-1 flex h-8 w-8 items-center justify-center rounded-full bg-primary/10">
          <Sparkles className="h-4 w-4 text-primary" />
        </div>
      </div>
      <h3 className="font-heading text-xl font-semibold">
        No bookmarks yet
      </h3>
      <p className="mt-2 max-w-sm text-center text-sm text-muted-foreground">
        Start saving your favorite links by clicking the{" "}
        <span className="font-medium text-foreground">&ldquo;Add Bookmark&rdquo;</span>{" "}
        button above. They&apos;ll sync across all your tabs in real-time.
      </p>
    </motion.div>
  );
}
