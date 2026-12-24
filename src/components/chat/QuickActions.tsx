"use client";

import { Code2, Briefcase, GraduationCap, Mail, BookOpen, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

interface QuickActionsProps {
  onCommand: (command: string) => void;
  disabled?: boolean;
}

const commands = [
  { command: "/skills", label: "Skills", icon: Code2 },
  { command: "/projects", label: "Projects", icon: Sparkles },
  { command: "/experience", label: "Experience", icon: Briefcase },
  { command: "/education", label: "Education", icon: GraduationCap },
  { command: "/blog", label: "Blog", icon: BookOpen },
  { command: "/hire", label: "Hire Me", icon: Mail },
];

export default function QuickActions({ onCommand, disabled }: QuickActionsProps) {
  return (
    <div className="flex-shrink-0 border-b border-card-theme-border bg-surface-elevated/30">
      {/* scrolls sideways on phones instead of wrapping; the right edge fades to show there is more */}
      <div
        role="toolbar"
        aria-label="Quick questions"
        // a plain mouse wheel only scrolls up and down
        onWheel={(e) => {
          if (!e.deltaX) e.currentTarget.scrollLeft += e.deltaY;
        }}
        className={cn(
          "flex gap-2 overflow-x-auto overscroll-contain px-3 py-2.5 sm:px-4 scrollbar-hide",
          "[mask-image:linear-gradient(to_right,#000_calc(100%-1.5rem),transparent)]"
        )}
      >
        {commands.map(({ command, label, icon: Icon }) => (
          <button
            key={command}
            type="button"
            onClick={() => onCommand(command)}
            disabled={disabled}
            className={cn(
              "flex shrink-0 items-center gap-1.5 whitespace-nowrap px-3 py-1.5",
              "rounded-full text-xs font-medium",
              "bg-foreground/5 hover:bg-foreground/10",
              "border border-card-theme-border hover:border-terminal-green/30",
              "text-terminal-muted hover:text-terminal-green",
              "transition-colors duration-200",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terminal-green/50",
              "disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-foreground/5 disabled:hover:border-card-theme-border disabled:hover:text-terminal-muted"
            )}
          >
            <Icon size={12} aria-hidden="true" />
            <span>{label}</span>
          </button>
        ))}
        {/* room for the last chip to clear the faded edge */}
        <span aria-hidden="true" className="w-4 shrink-0" />
      </div>
    </div>
  );
}
