"use client";

import { cn } from "@/lib/utils";
import { aiConfig } from "@/config/ai";
import { useChat } from "ai/react";
import { AlertTriangle, ArrowDown, Bot, RotateCcw, Sparkles, X } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import AgentMessage from "./AgentMessage";
import AgentInput from "./AgentInput";
import QuickActions from "./QuickActions";

interface AgentChatProps {
  id?: string;
  open: boolean;
  onClose: () => void;
}

/** Size of the floating panel on wider screens, before the visitor resizes it. */
const DEFAULT_SIZE = { width: 620, height: 600 };

/**
 * Where the chat fills the screen: narrow screens, and short ones (a phone on
 * its side). The opposite of the `chat-panel:` variant in tailwind.config.ts.
 */
const PHONE_QUERY = "(max-width: 639px), (max-height: 499px)";

// useLayoutEffect warns when rendered on the server (this component is, closed).
const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(false);
  useEffect(() => {
    const mql = window.matchMedia(query);
    const update = () => setMatches(mql.matches);
    update();
    mql.addEventListener("change", update);
    return () => mql.removeEventListener("change", update);
  }, [query]);
  return matches;
}

/**
 * What to tell the visitor when a reply fails. The chat route's own error
 * messages are short sentences ending in "please try again", so they are shown
 * as they are; anything else (a JSON or HTML error page, a timeout) gets a
 * generic line instead of raw text.
 */
function friendlyError(error: Error): string {
  const message = error.message?.trim() ?? "";
  if (/failed to fetch|networkerror|load failed|network request failed/i.test(message)) {
    return "Couldn't reach the server. Check your connection and try again.";
  }
  if (/please try again/i.test(message) && message.length <= 160 && !/^[{<]/.test(message)) {
    return message;
  }
  return "Something went wrong on my end. Please try again in a moment.";
}

const headerButtonClass = cn(
  "flex h-9 w-9 items-center justify-center rounded-lg transition-colors",
  "text-terminal-muted hover:bg-foreground/10 hover:text-foreground",
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terminal-green/50",
  "disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-terminal-muted"
);

export default function AgentChat({ id, open, onClose }: AgentChatProps) {
  const { messages, input, setInput, setMessages, isLoading, error, append, reload, stop } = useChat({
    api: "/api/chat",
    // Re-render at most every 50 ms while a reply streams in: smoother on phones.
    experimental_throttle: 50,
    // A warning, not an error: the failure is handled and shown in the chat.
    onError: (err) => console.warn("❌ Chat error:", err),
  });

  const isPhone = useMediaQuery(PHONE_QUERY);
  // A mouse or trackpad (not a touch screen): safe to focus the input without popping up a keyboard.
  const hasFinePointer = useMediaQuery("(pointer: fine)");

  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const [dimensions, setDimensions] = useState(DEFAULT_SIZE);
  const [isResizing, setIsResizing] = useState(false);
  const resizeRef = useRef<{ startX: number; startY: number; startWidth: number; startHeight: number } | null>(null);

  // Whether the message list is scrolled to (near) its end; if not, a button jumps there.
  const [atBottom, setAtBottom] = useState(true);
  // While true, the list follows a reply as it streams in (see the scroll effect below).
  const followRef = useRef(false);
  const wasLoadingRef = useRef(false);

  // useChat can't clear its error, so "New chat" hides the current one instead.
  const [dismissedError, setDismissedError] = useState<Error | undefined>();
  const visibleError = error && error !== dismissedError && !isLoading ? error : undefined;

  // Reset dimensions on close
  useEffect(() => {
    if (!open) {
      setDimensions(DEFAULT_SIZE);
    }
  }, [open]);

  // Close on a click outside the floating panel. Not on phones, where the chat
  // fills the screen, and not for the chat button, which toggles the chat itself.
  useEffect(() => {
    if (!open || isPhone) return;
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Element | null;
      if (!target || panelRef.current?.contains(target) || target.closest?.("[data-chat-toggle]")) return;
      onClose();
    };
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [open, isPhone, onClose]);

  // Escape closes the chat.
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  // Phones: size the chat to the part of the screen the keyboard leaves visible.
  // A plain full-height panel stays as tall as the screen when the keyboard
  // opens, so iOS scrolls the header (and the close button) out of view.
  useEffect(() => {
    const root = rootRef.current;
    const viewport = window.visualViewport;
    if (!open || !isPhone || !root || !viewport) return;
    const update = () => {
      root.style.setProperty("--chat-height", `${viewport.height}px`);
      root.style.setProperty("--chat-top", `${viewport.offsetTop}px`);
    };
    update();
    viewport.addEventListener("resize", update);
    viewport.addEventListener("scroll", update);
    return () => {
      viewport.removeEventListener("resize", update);
      viewport.removeEventListener("scroll", update);
      root.style.removeProperty("--chat-height");
      root.style.removeProperty("--chat-top");
    };
  }, [open, isPhone]);

  // Phones: the open chat fills the screen like a page of its own, so the back
  // button or swipe should close it instead of leaving the site. Opening adds a
  // history entry (Next.js copies its router state into it); going back closes
  // the chat; closing it another way (X, Escape) removes the entry again.
  useEffect(() => {
    if (!open || !isPhone) return;
    window.history.pushState({ chatOpen: true }, "");
    let closedByBack = false;
    const handlePopState = () => {
      closedByBack = true;
      onClose();
    };
    window.addEventListener("popstate", handlePopState);
    return () => {
      window.removeEventListener("popstate", handlePopState);
      if (!closedByBack && window.history.state?.chatOpen) window.history.back();
    };
  }, [open, isPhone, onClose]);

  // Focus the input when the chat opens, but only with a mouse or trackpad: on
  // a touch screen it would pop up the keyboard over the welcome screen.
  useEffect(() => {
    if (!open || !hasFinePointer) return;
    const timer = window.setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 50);
    return () => window.clearTimeout(timer);
  }, [open, hasFinePointer]);

  // When the chat closes with focus inside it, hand focus back to the chat button.
  const wasOpenRef = useRef(open);
  useEffect(() => {
    if (wasOpenRef.current && !open && panelRef.current?.contains(document.activeElement)) {
      document.querySelector<HTMLElement>("[data-chat-toggle]")?.focus();
    }
    wasOpenRef.current = open;
  }, [open]);

  const startResizing = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsResizing(true);
    resizeRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      startWidth: dimensions.width,
      startHeight: dimensions.height,
    };
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isResizing || !resizeRef.current) return;

      const deltaX = resizeRef.current.startX - e.clientX;
      const deltaY = resizeRef.current.startY - e.clientY;

      // Every edge now expands both dimensions simultaneously for maximum flexibility.
      // Capped at the space the window has (as the CSS max size is), so dragging
      // past the edge doesn't build up size that has to be dragged back first.
      const maxWidth = Math.min(1000, window.innerWidth - 32);
      const maxHeight = Math.min(800, window.innerHeight - 120);
      const newWidth = Math.min(Math.max(320, resizeRef.current.startWidth + deltaX), maxWidth);
      const newHeight = Math.min(Math.max(300, resizeRef.current.startHeight + deltaY), maxHeight);

      setDimensions({ width: newWidth, height: newHeight });
    };

    const handleMouseUp = () => {
      setIsResizing(false);
      resizeRef.current = null;
    };

    if (isResizing) {
      window.addEventListener("mousemove", handleMouseMove);
      window.addEventListener("mouseup", handleMouseUp);
    }

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isResizing, dimensions]);

  const updateAtBottom = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    setAtBottom(el.scrollHeight - el.scrollTop - el.clientHeight < 48);
  }, []);

  // Once the visitor scrolls, touches or clicks the list, stop moving it for them.
  const stopFollowing = useCallback(() => {
    followRef.current = false;
  }, []);

  // After a question is sent, follow the reply as it streams in, but only until
  // the question reaches the top of the list: a long answer is then read from
  // its start, instead of the view racing to its end.
  useIsomorphicLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    if (followRef.current) {
      const questions = el.querySelectorAll<HTMLElement>('[data-role="user"]');
      const question = questions[questions.length - 1];
      const bottom = el.scrollHeight - el.clientHeight;
      const target = question ? Math.min(bottom, question.offsetTop - 12) : bottom;
      if (target > el.scrollTop) el.scrollTop = target;
    }
    // The reply has ended (answered, stopped or failed): stop following.
    if (wasLoadingRef.current && !isLoading) followRef.current = false;
    wasLoadingRef.current = isLoading;
    updateAtBottom();
  }, [messages, isLoading, visibleError, updateAtBottom]);

  const scrollToBottom = () => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  };

  /** Sends a question, quick command or suggestion. Leaves the typed draft alone. */
  const send = useCallback(
    (text: string) => {
      const content = text.trim();
      if (!content || isLoading) return;
      followRef.current = true;
      // On a touch screen, put the keyboard away so the answer gets the whole screen.
      if (!hasFinePointer) inputRef.current?.blur();
      void append({ role: "user", content });
    },
    [isLoading, hasFinePointer, append]
  );

  const sendTyped = () => {
    if (!input.trim() || isLoading) return;
    send(input);
    setInput("");
  };

  const retry = () => {
    followRef.current = true;
    void reload();
  };

  const newChat = () => {
    if (isLoading) return;
    setMessages([]);
    setDismissedError(error);
    followRef.current = false;
    if (hasFinePointer) inputRef.current?.focus();
  };

  const lastMessageIsUser = messages[messages.length - 1]?.role === "user";

  return (
    <div
      ref={rootRef}
      id={id}
      role="dialog"
      aria-modal={isPhone ? true : undefined}
      aria-labelledby="ai-chat-title"
      className={cn(
        "fixed z-50",
        // Phones: the whole visible screen (height and top come from the
        // visualViewport effect, so the keyboard never covers the chat).
        "inset-x-0 top-[var(--chat-top,0px)] h-[var(--chat-height,100dvh)]",
        // Wide and tall enough screens: a floating panel above the chat button.
        "chat-panel:inset-x-auto chat-panel:top-auto chat-panel:h-auto chat-panel:bottom-24 chat-panel:right-4",
        "chat-panel:w-[var(--chat-width)] chat-panel:max-w-[calc(100vw-2rem)]",
        // Animation; `invisible` also takes the closed chat out of the tab order.
        "transition-[opacity,transform,visibility] duration-300 ease-out motion-reduce:transition-none",
        open
          ? "visible opacity-100 translate-y-0 chat-panel:scale-100"
          : "invisible opacity-0 translate-y-6 chat-panel:scale-95 pointer-events-none",
        isResizing && "transition-none"
      )}
      style={{ "--chat-width": `${dimensions.width}px` } as CSSProperties}
    >
      <div
        ref={panelRef}
        className={cn(
          "relative flex h-full flex-col overflow-hidden",
          "bg-surface-elevated chat-panel:bg-surface-elevated/90 chat-panel:backdrop-blur-2xl",
          // Never taller than the window, so the header can't end up off-screen.
          "chat-panel:h-[var(--chat-panel-height)] chat-panel:max-h-[calc(100dvh-7.5rem)]",
          "chat-panel:rounded-2xl chat-panel:border chat-panel:transition-colors",
          isResizing
            ? "chat-panel:border-terminal-green/50 chat-panel:ring-4 chat-panel:ring-terminal-green/10 chat-panel:shadow-[0_0_40px_-12px_rgba(34,197,94,0.3)]"
            : "chat-panel:border-card-theme-border chat-panel:shadow-chat-panel chat-panel:ring-1 chat-panel:ring-terminal-green/20"
        )}
        style={{ "--chat-panel-height": `${dimensions.height}px` } as CSSProperties}
      >
        {/* Resize handles (mouse only, and only on the floating panel) */}
        <div
          onMouseDown={startResizing}
          className="absolute top-0 left-0 w-6 h-6 cursor-nw-resize z-[60] group hidden chat-panel:block"
        >
          <div className="absolute top-1.5 left-1.5 w-1.5 h-1.5 rounded-full bg-terminal-green/20 group-hover:bg-terminal-green/50 transition-colors" />
        </div>

        <div
          onMouseDown={startResizing}
          className="absolute top-0 inset-x-6 h-2 cursor-nw-resize z-[60] hover:bg-terminal-green/10 transition-colors hidden chat-panel:block"
        />

        <div
          onMouseDown={startResizing}
          className="absolute inset-y-6 left-0 w-2 cursor-nw-resize z-[60] hover:bg-terminal-green/10 transition-colors hidden chat-panel:block"
        />

        {/* Header with animated gradient */}
        <div className="relative flex-shrink-0 px-4 py-3 bg-gradient-to-r from-surface-secondary/50 to-surface-elevated/50">
          {/* Animated gradient border */}
          <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-terminal-green/50 to-transparent" />

          <div className="flex items-center justify-between gap-3">
            {/* AI Avatar + Title */}
            <div className="flex min-w-0 items-center gap-3">
              <div className="relative flex-shrink-0">
                <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-terminal-green/20 to-terminal-cyan/20 flex items-center justify-center border border-terminal-green/30">
                  <Bot size={18} className="text-terminal-green" />
                </div>
                {/* Online indicator */}
                <div className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-terminal-green animate-pulse ring-2 ring-surface-primary/50" />
              </div>
              <div className="min-w-0">
                <h2 id="ai-chat-title" className="truncate text-sm font-medium text-foreground">
                  Yuvraj&apos;s AI
                </h2>
                <p className="truncate text-xs text-terminal-muted">Always online</p>
              </div>
            </div>

            <div className="flex flex-shrink-0 items-center gap-1">
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={newChat}
                  disabled={isLoading}
                  className={headerButtonClass}
                  aria-label="Start a new chat"
                  title="New chat"
                >
                  <RotateCcw size={16} />
                </button>
              )}
              <button type="button" onClick={onClose} className={headerButtonClass} aria-label="Close chat" title="Close">
                <X size={18} />
              </button>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <QuickActions onCommand={send} disabled={isLoading} />

        {/* Messages Area */}
        <div className="relative flex-1 min-h-0">
          <div
            ref={scrollRef}
            role="log"
            aria-label="Conversation"
            aria-busy={isLoading}
            onScroll={updateAtBottom}
            onWheel={stopFollowing}
            onTouchMove={stopFollowing}
            onPointerDown={stopFollowing}
            onKeyDown={stopFollowing}
            className="chat-scrollbar relative h-full overflow-y-auto overscroll-contain px-3 py-4 sm:px-4 space-y-4"
          >
            {messages.length === 0 ? (
              // min-h-full, not h-full: on short screens (a phone on its side)
              // the welcome screen scrolls instead of being cut off at the top.
              <div className="flex min-h-full flex-col items-center justify-center gap-5 py-2 text-center animate-slide-up-fade">
                {/* Animated AI Icon */}
                <div className="relative">
                  <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-br from-terminal-green/20 to-terminal-cyan/20 flex items-center justify-center border border-terminal-green/30 animate-float">
                    <Bot size={30} className="text-terminal-green" />
                  </div>
                  {/* Decorative sparkles */}
                  <Sparkles size={14} className="absolute -top-1 -right-1 text-terminal-cyan animate-pulse" />
                </div>

                <div className="space-y-1.5">
                  <p className="text-foreground font-medium text-sm">Hey! I&apos;m Yuvraj&apos;s AI Agent</p>
                  <p className="text-terminal-muted text-xs max-w-[280px]">
                    Ask me about skills, projects, experience, or anything else!
                  </p>
                </div>

                {/* Starter questions */}
                <div className="flex w-full max-w-sm flex-col gap-2">
                  {aiConfig.suggestedQuestions.map((question) => (
                    <button
                      key={question}
                      type="button"
                      onClick={() => send(question)}
                      disabled={isLoading}
                      className={cn(
                        "flex items-start gap-2 rounded-xl border border-card-theme-border bg-foreground/5 px-3.5 py-2.5",
                        "text-left text-[13px] leading-snug text-terminal-text",
                        "transition-colors hover:border-terminal-green/30 hover:bg-foreground/10",
                        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terminal-green/50",
                        "disabled:opacity-50"
                      )}
                    >
                      <span aria-hidden="true" className="font-mono text-terminal-green">
                        &gt;
                      </span>
                      <span>{question}</span>
                    </button>
                  ))}
                </div>

                {/* Easter egg hint */}
                <div className="px-3 py-2 rounded-lg bg-foreground/5 border border-card-theme-border">
                  <p className="text-xs text-terminal-muted">
                    <span className="text-terminal-cyan">Pro tip:</span> Try typing{" "}
                    <code className="px-1.5 py-0.5 rounded bg-terminal-green/10 text-terminal-green text-[10px]">
                      sudo hire yuvraj
                    </code>
                  </p>
                </div>
              </div>
            ) : (
              <>
                {messages.map((message) => (
                  <AgentMessage
                    key={message.id}
                    role={message.role as "user" | "assistant"}
                    content={message.content}
                  />
                ))}

                {isLoading && lastMessageIsUser && (
                  <div role="status" className="flex items-center gap-3 animate-slide-up-fade">
                    <div className="hidden sm:flex w-8 h-8 rounded-lg bg-gradient-to-br from-terminal-green/20 to-terminal-cyan/20 items-center justify-center border border-terminal-green/30">
                      <Bot size={16} className="text-terminal-green animate-pulse" />
                    </div>
                    <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-foreground/5 border border-card-theme-border">
                      <span className="inline-flex gap-1">
                        <span
                          className="w-1.5 h-1.5 rounded-full bg-terminal-green animate-bounce"
                          style={{ animationDelay: "0ms" }}
                        />
                        <span
                          className="w-1.5 h-1.5 rounded-full bg-terminal-green animate-bounce"
                          style={{ animationDelay: "150ms" }}
                        />
                        <span
                          className="w-1.5 h-1.5 rounded-full bg-terminal-green animate-bounce"
                          style={{ animationDelay: "300ms" }}
                        />
                      </span>
                      <span className="text-xs text-terminal-muted">Thinking...</span>
                    </div>
                  </div>
                )}

                {/* One error line with a retry, instead of an error message in the chat history */}
                {visibleError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-600 dark:text-red-400 sm:ml-11"
                  >
                    <AlertTriangle size={14} aria-hidden="true" className="mt-0.5 flex-shrink-0" />
                    <p className="flex-1 leading-relaxed">{friendlyError(visibleError)}</p>
                    <button
                      type="button"
                      onClick={retry}
                      className="flex-shrink-0 rounded-md border border-red-500/30 px-2.5 py-1 font-medium transition-colors hover:bg-red-500/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/40"
                    >
                      Retry
                    </button>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Jump to the latest message when scrolled up */}
          {messages.length > 0 && !atBottom && (
            <button
              type="button"
              onClick={scrollToBottom}
              aria-label="Scroll to the latest message"
              className={cn(
                "absolute bottom-3 left-1/2 -translate-x-1/2 flex h-9 w-9 items-center justify-center rounded-full",
                "border border-card-theme-border bg-surface-elevated text-terminal-muted shadow-lg",
                "transition-colors hover:text-terminal-green hover:border-terminal-green/40",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terminal-green/50"
              )}
            >
              <ArrowDown size={16} />
            </button>
          )}
        </div>

        {/* Input Area */}
        <AgentInput
          value={input}
          onChange={setInput}
          onSend={sendTyped}
          onStop={stop}
          isLoading={isLoading}
          inputRef={inputRef}
        />
      </div>
    </div>
  );
}
