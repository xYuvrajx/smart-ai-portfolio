"use client";

import { useState } from "react";
import Link from "next/link";
import { Calendar, Clock, FileText } from "lucide-react";
import type { PostData } from "@/utils/markdown";

interface BlogListProps {
  posts: PostData[];
}

const ALL = "All";

export default function BlogList({ posts }: BlogListProps) {
  const [selected, setSelected] = useState<string>(ALL);

  const countIn = (category: string) => posts.filter((p) => p.category === category).length;
  const categories = [...new Set(posts.map((post) => post.category))].sort(
    (a, b) => countIn(b) - countIn(a) || a.localeCompare(b)
  );

  const filteredPosts =
    selected === ALL ? posts : posts.filter((p) => p.category === selected);

  const featured = filteredPosts[0];
  const rest = filteredPosts.slice(1);

  return (
    <>
      <div className="flex gap-2 mb-8 -mx-4 px-4 py-1 overflow-x-auto scrollbar-hide sm:mx-0 sm:px-0 sm:flex-wrap">
        <button
          type="button"
          aria-pressed={selected === ALL}
          onClick={() => setSelected(ALL)}
          className={`shrink-0 px-3 py-1.5 rounded-full text-sm font-medium border transition-colors cursor-pointer ${
            selected === ALL
              ? "bg-terminal-green/20 text-terminal-green border-terminal-green/30"
              : "bg-white/5 text-terminal-muted border-card-theme-border hover:border-terminal-cyan/30 hover:text-terminal-cyan"
          }`}
        >
          All ({posts.length})
        </button>
        {categories.map((category) => (
          <button
            type="button"
            key={category}
            aria-pressed={selected === category}
            onClick={() => setSelected(category)}
            className={`shrink-0 px-3 py-1.5 rounded-full text-sm font-medium border transition-colors cursor-pointer ${
              selected === category
                ? "bg-terminal-green/20 text-terminal-green border-terminal-green/30"
                : "bg-white/5 text-terminal-muted border-card-theme-border hover:border-terminal-cyan/30 hover:text-terminal-cyan"
            }`}
          >
            {category} ({countIn(category)})
          </button>
        ))}
      </div>

      {featured && (
        <Link href={`/blog/${featured.id}`} className="block mb-8 group">
          <div className="relative rounded-2xl overflow-hidden bg-card-theme-bg border border-card-theme-border hover:border-terminal-green/30 transition-all duration-300">
            <div className="absolute inset-0 bg-gradient-to-br from-terminal-green/5 to-terminal-cyan/5 opacity-0 group-hover:opacity-100 transition-opacity" />
            <div className="relative p-6 md:p-8">
              <div className="flex items-center gap-2 mb-4">
                <span className="px-2 py-1 rounded-full text-xs font-medium bg-terminal-green/20 text-terminal-green">
                  Latest
                </span>
                <span className="px-2 py-1 rounded-full text-xs font-medium bg-foreground/10 text-terminal-muted">
                  {featured.category}
                </span>
              </div>
              <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-3 group-hover:text-terminal-green transition-colors">
                {featured.title}
              </h2>
              <p className="text-terminal-muted mb-4 line-clamp-3 max-w-3xl">
                {featured.description}
              </p>
              <div className="flex items-center gap-4 text-sm text-terminal-muted">
                <span className="flex items-center gap-1.5">
                  <Calendar size={14} className="text-terminal-cyan" />
                  {featured.date}
                </span>
                <span className="flex items-center gap-1.5">
                  <Clock size={14} className="text-terminal-cyan" />
                  {featured.readTime}
                </span>
              </div>
            </div>
          </div>
        </Link>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {rest.map((post) => (
          <Link
            key={post.id}
            href={`/blog/${post.id}`}
            className="group block rounded-xl overflow-hidden bg-card-theme-bg border border-card-theme-border hover:border-terminal-green/30 transition-all duration-300 hover:-translate-y-1"
          >
            <div className="flex h-full flex-col p-5">
              <div className="flex items-center gap-2 mb-3">
                <FileText size={16} className="text-terminal-cyan group-hover:text-terminal-green transition-colors" />
                <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-foreground/10 text-terminal-muted">
                  {post.category}
                </span>
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-2 group-hover:text-terminal-green transition-colors line-clamp-2">
                {post.title}
              </h3>
              <p className="text-sm text-terminal-muted mb-4 line-clamp-2">
                {post.description}
              </p>
              <div className="mt-auto flex items-center gap-3 text-xs text-terminal-muted">
                <span className="flex items-center gap-1">
                  <Calendar size={12} />
                  {post.date}
                </span>
                <span className="flex items-center gap-1">
                  <Clock size={12} />
                  {post.readTime}
                </span>
              </div>
            </div>
          </Link>
        ))}
      </div>

      {filteredPosts.length === 0 && (
        <div className="text-center py-16">
          <FileText size={48} className="mx-auto text-terminal-muted mb-4" />
          <h3 className="text-lg font-semibold text-foreground mb-2">No posts yet</h3>
          <p className="text-terminal-muted">Check back soon for new content!</p>
        </div>
      )}
    </>
  );
}
