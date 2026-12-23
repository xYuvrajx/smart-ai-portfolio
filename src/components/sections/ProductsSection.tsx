"use client";

import { motion } from "framer-motion";
import { projects } from "@/config";
import { ArrowUpRight, Github } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { getTechIcon } from "@/lib/icons";

const statusColors = {
  active: "bg-green-100 dark:bg-green-500/20 text-green-700 dark:text-green-400 border-green-300 dark:border-green-500/30",
  building: "bg-yellow-100 dark:bg-yellow-500/20 text-yellow-700 dark:text-yellow-400 border-yellow-300 dark:border-yellow-500/30",
  planned: "bg-slate-100 dark:bg-slate-500/20 text-slate-600 dark:text-slate-400 border-slate-300 dark:border-slate-500/30",
};

const statusLabels = {
  active: "Live",
  building: "In Progress",
  planned: "Coming Soon",
};

export default function ProductsSection() {
  return (
    // md+: one row (2 cards visible on tablets, 3 on small laptops, 4 on wide
    // screens); any extra cards are reachable by horizontal scroll.
    <div className="h-full flex flex-col md:flex-row gap-2.5 overflow-y-auto md:overflow-y-hidden md:overflow-x-auto md:snap-x md:snap-mandatory products-scrollbar">
      {projects.map((project, index) => {
        const href = project.url || project.githubUrl || "#";
        // Separate code link only when the card itself points somewhere else.
        const repoUrl = project.githubUrl && project.githubUrl !== href ? project.githubUrl : undefined;

        return (
          <motion.div
            key={project.name}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 + index * 0.1 }}
            className="group relative flex-shrink-0 md:snap-start md:w-[calc((100%-0.625rem)/2)] lg:w-[calc((100%-1.25rem)/3)] xl:w-[calc((100%-1.875rem)/4)] h-[280px] sm:h-[320px] md:h-full"
          >
            <Link
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="block h-full rounded-2xl border border-card-theme-border bg-products-bg overflow-hidden hover:border-terminal-green/30 transition-all duration-500 relative"
            >
              {/* Full Image Background */}
              <div className="absolute inset-0 flex items-center justify-center p-3 pb-28">
                {project.image ? (
                  <div className="absolute inset-0 overflow-hidden">
                    <Image
                      src={project.image}
                      alt={`${project.name} preview`}
                      fill
                      sizes="(min-width: 1280px) 25vw, (min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
                      priority={index < 4}
                      className="object-cover object-top group-hover:scale-105 transition-transform duration-500 opacity-90"
                    />
                  </div>
                ) : (
                  <div className="absolute inset-0 bg-gradient-to-br from-terminal-green/10 to-terminal-cyan/10" />
                )}
              </div>

              {/* Gradient Overlay for text readability */}
              <div className="absolute inset-0 bg-gradient-to-t from-products-overlay via-products-overlay/95 via-45% md:via-products-overlay/80 md:via-35% to-transparent" />

              {/* Status badges - Top */}
              <div className="absolute top-3 left-3 flex items-center gap-1.5 z-10">
                <span
                  className={`px-2 py-0.5 text-[8px] lg:text-[9px] font-medium rounded-full border backdrop-blur-sm ${statusColors[project.status]}`}
                >
                  {statusLabels[project.status]}
                </span>
                {index === 0 && (
                  <span className="px-2 py-0.5 text-[8px] lg:text-[9px] text-gray-700 dark:text-foreground/80 bg-white/70 dark:bg-white/10 backdrop-blur-sm rounded-full border border-black/10 dark:border-white/10">
                    Featured
                  </span>
                )}
              </div>

              {/* Arrow indicator - Top Right (left of the GitHub button when there is one) */}
              <div
                className={`absolute top-3 ${repoUrl ? "right-11" : "right-3"} w-7 h-7 rounded-lg bg-white/70 dark:bg-white/10 backdrop-blur-sm border border-black/10 dark:border-white/10 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300 z-10`}
              >
                <ArrowUpRight
                  size={14}
                  className="text-foreground group-hover:text-terminal-green transition-colors"
                />
              </div>

              {/* Content Overlay - Bottom */}
              <div className="absolute inset-x-0 bottom-0 p-3 z-10">
                <h3 className="text-sm lg:text-base font-bold text-foreground group-hover:text-terminal-green transition-colors mb-1">
                  {project.name}
                </h3>

                <p className="text-[10px] lg:text-[11px] text-foreground/70 mb-2 line-clamp-2">
                  {project.description}
                </p>

                <div className="flex flex-wrap gap-1">
                  {project.tech.slice(0, 3).map((tech) => {
                    const TechIcon = getTechIcon(tech);
                    return (
                      <span
                        key={tech}
                        className="inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[7px] lg:text-[8px] font-medium rounded
                                   bg-white/80 dark:bg-white/10 border border-black/10 dark:border-white/10
                                   text-gray-700 dark:text-terminal-cyan backdrop-blur-sm"
                      >
                        <TechIcon size={9} className="flex-shrink-0" aria-hidden />
                        {tech}
                      </span>
                    );
                  })}
                  {project.tech.length > 3 && (
                    <span className="px-1 py-0.5 text-[7px] lg:text-[8px] text-foreground/70 dark:text-foreground/50">
                      +{project.tech.length - 3}
                    </span>
                  )}
                </div>
              </div>
            </Link>

            {/* Source code link (a sibling of the card link, never nested in it) */}
            {repoUrl && (
              <a
                href={repoUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${project.name} source code on GitHub`}
                title="Source code on GitHub"
                className="absolute top-3 right-3 z-20 w-7 h-7 rounded-lg bg-white/70 dark:bg-white/10 backdrop-blur-sm border border-black/10 dark:border-white/10 flex items-center justify-center text-foreground hover:text-terminal-green transition-colors"
              >
                <Github size={14} />
              </a>
            )}
          </motion.div>
        );
      })}
    </div>
  );
}
