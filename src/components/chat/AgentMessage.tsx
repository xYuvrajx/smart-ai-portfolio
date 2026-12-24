"use client";

import { aiConfig } from "@/config/ai";
import { cn } from "@/lib/utils";
import { Bot, Github } from "lucide-react";
import { memo, type ReactNode } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

interface AgentMessageProps {
  role: "user" | "assistant";
  content: string;
}

function textOf(children: ReactNode): string {
  if (typeof children === "string" || typeof children === "number") return String(children);
  if (Array.isArray(children)) return children.map(textOf).join("");
  return "";
}

// defined once, not per render: messages re-render on every streamed chunk
const markdownComponents: Components = {
  a: ({ node, href, children, ...props }) => {
    // chat commands like /projects are not pages, only /blog is
    if (href && href !== "/blog" && Object.hasOwn(aiConfig.slashCommands, href)) return <>{children}</>;
    // new tab, to keep the conversation open
    const isMail = !!href?.startsWith("mailto:");
    const isGithub = !!href?.includes("github.com") && textOf(children).trim().toLowerCase() === "github";
    return (
      <a
        {...props}
        href={href ?? ""}
        target={isMail ? undefined : "_blank"}
        rel="noopener noreferrer"
        // inline, not inline-flex: a long link wraps with the sentence instead of jumping to its own line
        className="font-medium text-terminal-green underline decoration-terminal-green/40 underline-offset-2 hover:text-terminal-cyan hover:decoration-terminal-cyan transition-colors [overflow-wrap:anywhere]"
      >
        {isGithub && <Github size={13} aria-hidden="true" className="mr-1 inline-block align-[-2px]" />}
        {children}
      </a>
    );
  },
  p: ({ node, ...props }) => <p {...props} className="mb-2 last:mb-0 leading-relaxed" />,
  ul: ({ node, ...props }) => (
    <ul {...props} className="mb-2 last:mb-0 ml-4 list-disc space-y-1 marker:text-terminal-green/70" />
  ),
  ol: ({ node, ...props }) => (
    <ol {...props} className="mb-2 last:mb-0 ml-4 list-decimal space-y-1 marker:text-terminal-green/70" />
  ),
  li: ({ node, ...props }) => <li {...props} className="pl-0.5 leading-relaxed" />,
  strong: ({ node, ...props }) => <strong {...props} className="font-semibold text-foreground" />,
  code: ({ node, className, children, ...props }) => {
    // a fenced block without a language has no class either, but always ends with a line break
    const isInline = !className && !String(children).includes("\n");
    if (isInline) {
      return (
        <code
          {...props}
          className="px-1 py-0.5 rounded bg-surface-elevated/50 text-terminal-cyan text-xs font-mono [overflow-wrap:anywhere]"
        >
          {children}
        </code>
      );
    }
    return (
      <code {...props} className={cn(className, "font-mono")}>
        {children}
      </code>
    );
  },
  pre: ({ node, ...props }) => (
    <pre
      {...props}
      className="my-2 max-w-full p-3 rounded-lg bg-surface-elevated/80 border border-card-theme-border overflow-x-auto text-xs font-mono"
    />
  ),
  table: ({ node, ...props }) => (
    <div className="my-2 max-w-full overflow-x-auto">
      <table {...props} className="w-full border-collapse text-xs" />
    </div>
  ),
  th: ({ node, ...props }) => (
    <th
      {...props}
      className="border-b border-card-theme-border px-2 py-1.5 text-left font-semibold text-terminal-green [&_a]:break-words"
    />
  ),
  td: ({ node, ...props }) => (
    <td {...props} className="border-b border-card-theme-border px-2 py-1.5 align-top [&_a]:break-words" />
  ),
  h1: ({ node, ...props }) => (
    <h1 {...props} className="text-base font-bold text-terminal-green mb-2 mt-3 first:mt-0" />
  ),
  h2: ({ node, ...props }) => (
    <h2 {...props} className="text-sm font-bold text-terminal-green mb-2 mt-3 first:mt-0" />
  ),
  h3: ({ node, ...props }) => (
    <h3 {...props} className="text-sm font-semibold text-terminal-cyan mb-1 mt-2 first:mt-0" />
  ),
  hr: ({ node, ...props }) => <hr {...props} className="my-3 border-card-theme-border" />,
  blockquote: ({ node, ...props }) => (
    <blockquote
      {...props}
      className="border-l-2 border-terminal-cyan/50 pl-3 my-2 text-terminal-muted italic"
    />
  ),
};

const remarkPlugins = [remarkGfm];

function AgentMessage({ role, content }: AgentMessageProps) {
  if (role !== "assistant") {
    // the visitor's own text as typed, no Markdown
    return (
      <div data-role="user" className="flex justify-end animate-slide-up-fade">
        <div className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-tr-sm border border-terminal-green/30 bg-gradient-to-br from-terminal-green/20 to-terminal-cyan/10 px-4 py-2.5 text-sm leading-relaxed text-terminal-text">
          {content}
        </div>
      </div>
    );
  }

  return (
    <div data-role="assistant" className="flex gap-3 animate-slide-up-fade">
      <div
        aria-hidden="true"
        className="hidden sm:flex flex-shrink-0 w-8 h-8 rounded-lg bg-gradient-to-br from-terminal-green/20 to-terminal-cyan/20 items-center justify-center border border-terminal-green/30"
      >
        <Bot size={16} className="text-terminal-green" />
      </div>

      <div className="min-w-0 max-w-full sm:max-w-[85%] break-words rounded-2xl rounded-tl-sm border border-card-theme-border bg-foreground/5 px-4 py-3 text-sm text-terminal-text">
        <ReactMarkdown remarkPlugins={remarkPlugins} components={markdownComponents}>
          {content}
        </ReactMarkdown>
      </div>
    </div>
  );
}

// earlier messages don't change while a reply streams in
export default memo(AgentMessage);
