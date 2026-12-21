"use client";

import { SendHorizontal, Square } from "lucide-react";
import { useEffect, type RefObject } from "react";
import { cn } from "@/lib/utils";

interface AgentInputProps {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  onStop: () => void;
  isLoading: boolean;
  inputRef: RefObject<HTMLTextAreaElement>;
}

/** Tallest the box grows before it scrolls: about five lines. */
const MAX_INPUT_HEIGHT = 128;

export default function AgentInput({ value, onChange, onSend, onStop, isLoading, inputRef }: AgentInputProps) {
  const canSend = value.trim().length > 0 && !isLoading;

  // Grow with the text instead of scrolling a single line.
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, MAX_INPUT_HEIGHT)}px`;
  }, [value, inputRef]);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (canSend) onSend();
      }}
      // Bottom padding clears the home indicator when the page runs edge to edge.
      className="flex-shrink-0 border-t border-card-theme-border bg-surface-elevated/50 px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
    >
      <div className="flex items-end gap-2 rounded-xl border border-card-theme-border bg-foreground/5 py-1 pl-3 pr-1 transition-colors focus-within:border-terminal-green/40">
        <span aria-hidden="true" className="self-start py-1.5 font-mono text-sm leading-6 text-terminal-green">
          $
        </span>

        {/* The input stays usable while a reply streams in: disabling it would
            close the keyboard on phones. Only sending is blocked until it ends. */}
        <textarea
          ref={inputRef}
          rows={1}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            // Enter sends; Shift+Enter adds a line. Not while an IME is composing.
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              if (canSend) onSend();
            }
          }}
          placeholder="Ask me anything..."
          aria-label="Ask Yuvraj's AI a question"
          enterKeyHint="send"
          maxLength={1000}
          // 16px text on touch screens (any width, so a phone on its side
          // too): iOS Safari zooms the whole page into any input with smaller
          // text when it gets focus. 14px with a mouse or trackpad.
          className="flex-1 min-w-0 resize-none bg-transparent py-1.5 text-base leading-6 [@media(pointer:fine)]:text-sm text-terminal-text placeholder:text-terminal-muted/60 outline-none scrollbar-hide"
          style={{ maxHeight: MAX_INPUT_HEIGHT }}
        />

        {isLoading ? (
          <button
            type="button"
            onClick={onStop}
            aria-label="Stop the answer"
            title="Stop"
            className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg text-terminal-text transition-colors hover:bg-foreground/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terminal-green/50"
          >
            <Square size={13} className="fill-current" />
          </button>
        ) : (
          <button
            type="submit"
            disabled={!canSend}
            aria-label="Send message"
            title="Send"
            className={cn(
              "flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg transition-colors",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terminal-green/50",
              canSend
                ? "bg-terminal-green/15 text-terminal-green hover:bg-terminal-green/25"
                : "text-terminal-muted opacity-50 cursor-not-allowed"
            )}
          >
            <SendHorizontal size={16} />
          </button>
        )}
      </div>
    </form>
  );
}
