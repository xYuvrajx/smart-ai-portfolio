"use client";

import { cn } from "@/lib/utils";
import { aiConfig } from "@/config/ai";
import { personalInfo } from "@/config/personal";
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

const DEFAULT_SIZE = { width: 620, height: 600 };

// where the chat fills the screen: the opposite of the `chat-panel:` variant in tailwind.config.ts
const PHONE_QUERY = "(max-width: 639px), (max-height: 499px)";

// the route gives up on a silent model after about 26 s
const NO_REPLY_MS = 40_000;

// useLayoutEffect warns during SSR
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

// the route's own messages are safe to show; anything else gets a generic line
function friendlyError(error: Error): string {
  const message = error.message?.trim() ?? "";
  if (/failed to fetch|network ?error|load failed|network request failed/i.test(message)) {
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
    // smoother on phones while a reply streams in
    experimental_throttle: 50,
    // warn, not error: the failure is already shown in the chat
    onError: (err) => console.warn("Chat error:", err),
  });

  const isPhone = useMediaQuery(PHONE_QUERY);
  const hasFinePointer = useMediaQuery("(pointer: fine)");

  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const [dimensions, setDimensions] = useState(DEFAULT_SIZE);
  const [isResizing, setIsResizing] = useState(false);
  const resizeRef = useRef<{ startX: number; startY: number; startWidth: number; startHeight: number } | null>(null);

  // a phone held sideways with the keyboard up
  const [compact, setCompact] = useState(false);

  const [atBottom, setAtBottom] = useState(true);
  const followRef = useRef(false);
  const wasLoadingRef = useRef(false);
  const sentAtRef = useRef(0);

  // useChat can't clear its error: "New chat" hides it instead
  const [dismissedError, setDismissedError] = useState<Error | undefined>();
  const visibleError = error && error !== dismissedError && !isLoading ? error : undefined;
  const errorText = visibleError ? friendlyError(visibleError) : "";
  // only the daily-limit message has the address in it
  const dailyLimit = errorText.includes(personalInfo.email);

  useEffect(() => {
    if (!open) {
      setDimensions(DEFAULT_SIZE);
    }
  }, [open]);

  // a click outside closes the floating panel, except on the chat button (it toggles the chat itself)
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

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key !== "Tab" || !isPhone || !panelRef.current) return;
      // full screen: Tab stays in the chat, the page behind is covered
      event.preventDefault();
      const items = [...panelRef.current.querySelectorAll<HTMLElement>("button:enabled, a[href], textarea, [tabindex='0']")];
      const current = items.indexOf(document.activeElement as HTMLElement);
      const next = event.shiftKey ? (current > 0 ? current : items.length) - 1 : (current + 1) % items.length;
      items[next].focus();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, isPhone, onClose]);

  // phones: size the chat to the part of the screen the keyboard leaves visible. A full-height panel
  // stays as tall as the screen, and iOS scrolls the header and the close button out of view
  useEffect(() => {
    const root = rootRef.current;
    const viewport = window.visualViewport;
    if (!open || !isPhone || !root || !viewport) return;
    const update = () => {
      root.style.setProperty("--chat-height", `${viewport.height}px`);
      root.style.setProperty("--chat-top", `${viewport.offsetTop}px`);
      setCompact(viewport.height < 320);
    };
    update();
    viewport.addEventListener("resize", update);
    viewport.addEventListener("scroll", update);
    return () => {
      viewport.removeEventListener("resize", update);
      viewport.removeEventListener("scroll", update);
      root.style.removeProperty("--chat-height");
      root.style.removeProperty("--chat-top");
      setCompact(false);
    };
  }, [open, isPhone]);

  // phones: back button or swipe closes the chat instead of leaving the site. Opening adds a history
  // entry (Next.js copies its router state into it); closing with X or Escape removes it again
  useEffect(() => {
    if (!open || !isPhone) return;
    document.documentElement.style.overflow = "hidden";
    window.history.pushState({ chatOpen: true }, "");
    let closedByBack = false;
    const handlePopState = () => {
      closedByBack = true;
      onClose();
    };
    window.addEventListener("popstate", handlePopState);
    return () => {
      window.removeEventListener("popstate", handlePopState);
      document.documentElement.style.overflow = "";
      if (!closedByBack && window.history.state?.chatOpen) window.history.back();
    };
  }, [open, isPhone, onClose]);

  // a reload or the Forward button can land on that entry with the chat closed: step back off it
  useEffect(() => {
    const leaveChatEntry = () => {
      if (window.history.state?.chatOpen) window.history.back();
    };
    const timer = window.setTimeout(leaveChatEntry);
    window.addEventListener("popstate", leaveChatEntry);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("popstate", leaveChatEntry);
    };
  }, []);

  // touch screens focus the panel, not the input: the keyboard would pop up over the welcome screen
  useEffect(() => {
    if (!open) return;
    const target = hasFinePointer ? inputRef : panelRef;
    const timer = window.setTimeout(() => target.current?.focus({ preventScroll: true }), 50);
    return () => window.clearTimeout(timer);
  }, [open, hasFinePointer]);

  // closing with focus inside the chat hands it back to the chat button
  const wasOpenRef = useRef(open);
  useEffect(() => {
    if (wasOpenRef.current && !open && panelRef.current?.contains(document.activeElement)) {
      document.querySelector<HTMLElement>("[data-chat-toggle]")?.focus();
    }
    wasOpenRef.current = open;
  }, [open]);

  const startResizing = (e: React.MouseEvent) => {
    e.preventDefault();
    if (!panelRef.current) return;
    setIsResizing(true);
    // the size on screen: the window can cap it below `dimensions`
    const { width, height } = panelRef.current.getBoundingClientRect();
    resizeRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      startWidth: width,
      startHeight: height,
    };
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isResizing || !resizeRef.current) return;

      const deltaX = resizeRef.current.startX - e.clientX;
      const deltaY = resizeRef.current.startY - e.clientY;

      // every edge resizes both width and height
      // capped at the window like the CSS max size, or dragging past the edge builds up size to drag back
      const maxWidth = Math.min(1000, window.innerWidth - 32);
      const maxHeight = Math.min(800, window.innerHeight - 152);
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
  }, [isResizing]);

  const updateAtBottom = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    setAtBottom(el.scrollHeight - el.scrollTop - el.clientHeight < 48);
  }, []);

  const stopFollowing = useCallback(() => {
    followRef.current = false;
  }, []);

  // follow the reply only until the question reaches the top of the list:
  // a long answer is read from its start instead of the view racing to its end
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
    if (wasLoadingRef.current && !isLoading) {
      // the throttle draws the last words up to 50 ms after loading ends
      window.setTimeout(() => {
        if (!wasLoadingRef.current) followRef.current = false;
      }, 150);
    }
    wasLoadingRef.current = isLoading;
    updateAtBottom();
  }, [messages, isLoading, visibleError, updateAtBottom]);

  // keep the end in view when the list gets shorter, as when a phone keyboard opens
  const hasMessages = messages.length > 0;
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || !hasMessages) return;
    let height = el.clientHeight;
    const observer = new ResizeObserver(() => {
      if (el.scrollHeight - el.scrollTop - height < 48) el.scrollTop = el.scrollHeight;
      height = el.clientHeight;
      updateAtBottom();
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasMessages, updateAtBottom]);

  const scrollToBottom = () => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  };

  // quick commands and suggestions go through here too: the typed draft is left alone
  const send = useCallback(
    (text: string) => {
      const content = text.trim();
      if (!content || isLoading) return;
      followRef.current = true;
      sentAtRef.current = Date.now();
      // touch screens: put the keyboard away, the answer gets the whole screen
      if (hasFinePointer) inputRef.current?.focus();
      else inputRef.current?.blur();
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
    if (hasFinePointer) inputRef.current?.focus();
    void reload();
  };

  const stopAnswer = () => {
    // Stop takes the place of Send: the second click of a double click lands on it
    if (Date.now() - sentAtRef.current < 400) return;
    stop();
    if (hasFinePointer) inputRef.current?.focus();
  };

  const newChat = () => {
    if (isLoading) return;
    setMessages([]);
    setDismissedError(error);
    followRef.current = false;
    if (hasFinePointer) inputRef.current?.focus();
  };

  const lastMessageIsUser = messages[messages.length - 1]?.role === "user";

  useEffect(() => {
    if (!isLoading || !lastMessageIsUser) return;
    const timer = window.setTimeout(stop, NO_REPLY_MS);
    return () => window.clearTimeout(timer);
  }, [isLoading, lastMessageIsUser, stop]);

  return (
    <div
      ref={rootRef}
      id={id}
      role="dialog"
      aria-modal={isPhone ? true : undefined}
      aria-labelledby="ai-chat-title"
      className={cn(
        "fixed z-50",
        // phones: height and top come from the visualViewport effect
        "inset-x-0 top-[var(--chat-top,0px)] h-[var(--chat-height,100dvh)]",
        "chat-panel:inset-x-auto chat-panel:top-auto chat-panel:h-auto chat-panel:bottom-24 chat-panel:right-4",
        "chat-panel:w-[var(--chat-width)] chat-panel:max-w-[calc(100vw-2rem)]",
        // `invisible` also takes the closed chat out of the tab order
        // and is animated only on closing: a panel that isn't visible yet can't take focus
        open ? "transition-[opacity,transform]" : "transition-[opacity,transform,visibility]",
        "duration-300 ease-out motion-reduce:transition-none",
        open
          ? "visible opacity-100 translate-y-0 chat-panel:scale-100"
          : "invisible opacity-0 translate-y-6 chat-panel:scale-95 pointer-events-none",
        isResizing && "transition-none"
      )}
      style={{ "--chat-width": `${dimensions.width}px` } as CSSProperties}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        className={cn(
          "relative flex h-full flex-col overflow-hidden outline-none",
          "bg-surface-elevated chat-panel:bg-surface-elevated/90 chat-panel:backdrop-blur-2xl",
          // never tall enough to reach the navbar
          "chat-panel:h-[var(--chat-panel-height)] chat-panel:max-h-[calc(100dvh-9.5rem)]",
          "chat-panel:rounded-2xl chat-panel:border chat-panel:transition-colors",
          isResizing
            ? "chat-panel:border-terminal-green/50 chat-panel:ring-4 chat-panel:ring-terminal-green/10 chat-panel:shadow-[0_0_40px_-12px_rgba(34,197,94,0.3)]"
            : "chat-panel:border-card-theme-border chat-panel:shadow-chat-panel chat-panel:ring-1 chat-panel:ring-terminal-green/20"
        )}
        style={{ "--chat-panel-height": `${dimensions.height}px` } as CSSProperties}
      >
        {/* resize handles: mouse only, floating panel only */}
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

        {/* header */}
        <div className="relative flex-shrink-0 px-4 py-3 bg-gradient-to-r from-surface-secondary/50 to-surface-elevated/50">
          <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-terminal-green/50 to-transparent" />

          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <div className="relative flex-shrink-0">
                <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-terminal-green/20 to-terminal-cyan/20 flex items-center justify-center border border-terminal-green/30">
                  <Bot size={18} className="text-terminal-green" />
                </div>
                <div className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-terminal-green animate-pulse ring-2 ring-surface-primary/50" />
              </div>
              <div className="min-w-0">
                <h2 id="ai-chat-title" className="truncate text-sm font-medium text-foreground">
                  Yuvraj&apos;s AI
                </h2>
                <p className="truncate text-xs text-terminal-muted">{dailyLimit ? "Daily limit reached" : "Always online"}</p>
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

        {!compact && <QuickActions onCommand={send} disabled={isLoading} />}

        {/* messages */}
        <div className="relative flex-1 min-h-0">
          <div
            ref={scrollRef}
            role="log"
            tabIndex={0}
            aria-label="Conversation"
            aria-busy={isLoading}
            onScroll={updateAtBottom}
            onWheel={stopFollowing}
            onTouchMove={stopFollowing}
            onPointerDown={stopFollowing}
            onKeyDown={stopFollowing}
            className={cn(
              "chat-scrollbar relative h-full overflow-y-auto overscroll-contain px-3 sm:px-4 space-y-4",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-terminal-green/50",
              compact ? "py-1" : "py-4"
            )}
          >
            {messages.length === 0 ? (
              // min-h-full, not h-full: on a short screen the welcome screen scrolls instead of being cut off
              <div className="flex min-h-full flex-col items-center justify-center gap-5 py-2 text-center animate-slide-up-fade">
                <div className={cn("relative", compact && "hidden")}>
                  <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-br from-terminal-green/20 to-terminal-cyan/20 flex items-center justify-center border border-terminal-green/30 animate-float">
                    <Bot size={30} className="text-terminal-green" />
                  </div>
                  <Sparkles size={14} className="absolute -top-1 -right-1 text-terminal-cyan animate-pulse" />
                </div>

                <div className="space-y-1.5">
                  <p className="text-foreground font-medium text-sm">Hey! I&apos;m Yuvraj&apos;s AI Agent</p>
                  <p className="text-terminal-muted text-xs max-w-[280px]">
                    Ask me about skills, projects, experience, or anything else!
                  </p>
                </div>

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

                <div className="px-3 py-2 rounded-lg bg-foreground/5 border border-card-theme-border">
                  <p className="text-xs text-terminal-muted">
                    <span className="text-terminal-cyan">Pro tip:</span> Try typing{" "}
                    <code className="px-1.5 py-0.5 rounded bg-terminal-green/10 text-terminal-green text-xs">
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

                {!isLoading && !visibleError && lastMessageIsUser && (
                  <div
                    role="status"
                    className="flex items-center gap-2.5 rounded-xl border border-card-theme-border bg-foreground/5 p-3 text-xs text-terminal-muted sm:ml-11 animate-slide-up-fade"
                  >
                    <p className="flex-1 leading-relaxed">This question didn&apos;t get an answer.</p>
                    <button
                      type="button"
                      onClick={retry}
                      className="flex-shrink-0 rounded-md border border-card-theme-border px-2.5 py-1 font-medium transition-colors hover:bg-foreground/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terminal-green/50"
                    >
                      Retry
                    </button>
                  </div>
                )}

                {visibleError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-600 dark:text-red-400 sm:ml-11"
                  >
                    <AlertTriangle size={14} aria-hidden="true" className="mt-0.5 flex-shrink-0" />
                    {dailyLimit ? (
                      <p className="min-w-0 flex-1 leading-relaxed break-words">
                        {errorText.split(personalInfo.email)[0]}
                        <a href={`mailto:${personalInfo.email}`} className="font-medium underline underline-offset-2">
                          {personalInfo.email}
                        </a>
                      </p>
                    ) : (
                      <>
                        <p className="flex-1 leading-relaxed">{errorText}</p>
                        <button
                          type="button"
                          onClick={retry}
                          className="flex-shrink-0 rounded-md border border-red-500/30 px-2.5 py-1 font-medium transition-colors hover:bg-red-500/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/40"
                        >
                          Retry
                        </button>
                      </>
                    )}
                  </div>
                )}
              </>
            )}
          </div>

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

        <AgentInput
          value={input}
          onChange={setInput}
          onSend={sendTyped}
          onStop={stopAnswer}
          isLoading={isLoading}
          inputRef={inputRef}
        />
      </div>
    </div>
  );
}
