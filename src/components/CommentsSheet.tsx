"use client";

import { useState } from "react";
import { Send } from "lucide-react";
import type { Offer } from "@/lib/types";
import { useApp } from "@/lib/store";
import { MOCK_COMMENTS } from "@/lib/mockData";
import { UI, bi } from "@/lib/i18n";
import { formatCount } from "@/lib/format";
import { Sheet } from "./Sheet";

export function CommentsSheet({ offer, open, onClose }: { offer: Offer | null; open: boolean; onClose: () => void }) {
  const { lang, comments, addComment } = useApp();
  const [text, setText] = useState("");
  const mine = offer ? comments.filter((c) => c.offerId === offer.id) : [];

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!offer || !text.trim()) return;
    addComment(offer.id, text);
    setText("");
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      zIndex={80}
      title={
        <>
          {offer ? formatCount(offer.comment_count + mine.length) : 0} {bi(UI.comments, lang)}
        </>
      }
      footer={
        <form onSubmit={submit} className="flex items-center gap-2">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={500}
            placeholder={bi(UI.addComment, lang === "both" ? "en" : lang)}
            className="h-11 flex-1 rounded-full bg-white/10 px-4 text-sm outline-none ring-deal-orange/60 placeholder:text-white/40 focus:ring-2"
          />
          <button type="submit" disabled={!text.trim()} className="grid h-11 w-11 place-items-center rounded-full bg-deal-red disabled:opacity-40" aria-label="Post comment">
            <Send className="h-4 w-4" />
          </button>
        </form>
      }
    >
      <ul className="space-y-4">
        {mine.map((c) => (
          <Comment key={c.id} user="you" text={c.text} ago="now" highlight />
        ))}
        {MOCK_COMMENTS.map((c, i) => (
          <Comment key={i} user={c.user} text={c.text} ago={c.ago} />
        ))}
      </ul>
    </Sheet>
  );
}

function Comment({ user, text, ago, highlight }: { user: string; text: string; ago: string; highlight?: boolean }) {
  return (
    <li className="flex gap-3">
      <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-deal-orange to-deal-red text-sm font-black uppercase">
        {user[0]}
      </div>
      <div className="min-w-0 text-sm">
        <div className="text-xs font-bold text-white/60">
          {user} <span className="font-normal text-white/40">· {ago}</span>
          {highlight && <span className="ml-1 rounded bg-deal-orange/20 px-1 text-[10px] text-deal-orange">you</span>}
        </div>
        <p className="break-words font-sinhala leading-snug">{text}</p>
      </div>
    </li>
  );
}
