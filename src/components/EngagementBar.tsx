"use client";

import { motion } from "framer-motion";
import { Bookmark, Heart, MessageCircle, Share2 } from "lucide-react";
import type { Offer } from "@/lib/types";
import { useApp } from "@/lib/store";
import { cn, formatCount } from "@/lib/format";

/** TikTok-style floating vertical action rail. */
export function EngagementBar({
  offer,
  onComment,
  onShare,
  className,
}: {
  offer: Offer;
  onComment: () => void;
  onShare: () => void;
  className?: string;
}) {
  const { liked, saved, toggleLike, toggleSave, comments } = useApp();
  const isLiked = liked.has(offer.id);
  const isSaved = saved.has(offer.id);
  const localComments = comments.filter((c) => c.offerId === offer.id).length;

  return (
    <div className={cn("flex flex-col items-center gap-5", className)} onPointerDownCapture={(e) => e.stopPropagation()}>
      <Action
        label={isLiked ? "Unlike" : "Like"}
        count={offer.like_count + (isLiked ? 1 : 0)}
        onClick={() => toggleLike(offer.id)}
        active={isLiked}
      >
        <Heart className={cn("h-8 w-8", isLiked ? "fill-deal-red text-deal-red" : "fill-white/0 text-white")} strokeWidth={2.2} />
      </Action>
      <Action label="Comments" count={offer.comment_count + localComments} onClick={onComment}>
        <MessageCircle className="h-8 w-8 text-white" strokeWidth={2.2} />
      </Action>
      <Action
        label={isSaved ? "Remove bookmark" : "Save"}
        count={offer.save_count + (isSaved ? 1 : 0)}
        onClick={() => toggleSave(offer.id)}
        active={isSaved}
      >
        <Bookmark className={cn("h-8 w-8", isSaved ? "fill-deal-amber text-deal-amber" : "text-white")} strokeWidth={2.2} />
      </Action>
      <Action label="Share" count={offer.share_count} onClick={onShare}>
        <Share2 className="h-8 w-8 text-white" strokeWidth={2.2} />
      </Action>
    </div>
  );
}

function Action({
  label,
  count,
  onClick,
  active,
  children,
}: {
  label: string;
  count: number;
  onClick: () => void;
  active?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button onClick={onClick} aria-label={label} aria-pressed={active} className="group flex flex-col items-center gap-1">
      <motion.span
        whileTap={{ scale: 0.8 }}
        animate={active ? { scale: [1, 1.3, 1] } : { scale: 1 }}
        transition={{ duration: 0.3 }}
        className="grid h-12 w-12 place-items-center rounded-full bg-black/25 drop-shadow-[0_2px_6px_rgba(0,0,0,.6)] backdrop-blur-sm transition group-hover:bg-black/40"
      >
        {children}
      </motion.span>
      <span className="text-xs font-bold drop-shadow-[0_1px_2px_rgba(0,0,0,.9)]">{formatCount(count)}</span>
    </button>
  );
}
