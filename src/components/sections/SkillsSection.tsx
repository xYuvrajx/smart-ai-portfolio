"use client";

import { motion } from "framer-motion";
import { Code2 } from "lucide-react";
import { skillCategories } from "@/config";
import { getIcon, getTechIcon } from "@/lib/icons";

export default function SkillsSection() {
  return (
    <div className="h-full bento-card p-2.5 lg:p-3 flex flex-col overflow-hidden">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center gap-1.5 mb-3 flex-shrink-0"
      >
        <div className="w-5 h-5 rounded-lg bg-terminal-green/10 flex items-center justify-center">
          <Code2 size={11} className="text-terminal-green" />
        </div>
        <h2 className="text-xs font-semibold text-foreground">Skills</h2>
      </motion.div>

      {/* Categories, in resume order */}
      <div className="flex-1 flex flex-col gap-3 md:gap-2 2xl:gap-3 min-h-0 overflow-y-auto scrollbar-hide">
        {skillCategories.map((category, catIndex) => {
          const CategoryIcon = getIcon(category.icon, Code2);
          return (
            <motion.div
              key={category.name}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 + catIndex * 0.05 }}
              className="flex flex-col gap-1.5 md:gap-1 2xl:gap-1.5"
            >
              {/* Category label */}
              <div className="flex items-center gap-1">
                <CategoryIcon size={10} className="text-terminal-green flex-shrink-0" />
                <span className="text-[9px] 2xl:text-[10px] font-semibold text-foreground truncate">
                  {category.name}
                </span>
              </div>

              {/* Skill chips */}
              <ul className="flex flex-wrap gap-1">
                {category.skills.map((skill) => {
                  const SkillIcon = getTechIcon(skill.name);
                  return (
                    <li
                      key={skill.name}
                      className="inline-flex items-center gap-1 px-1.5 py-[3px] md:px-1 md:py-0.5 xl:px-1.5 2xl:py-[3px] rounded-md
                                 bg-inner-card-bg border border-inner-card-border
                                 text-[9px] md:text-[8px] xl:text-[9px] 2xl:text-[10px] text-foreground/80"
                    >
                      <SkillIcon className="w-[11px] h-[11px] md:w-[9px] md:h-[9px] xl:w-[10px] xl:h-[10px] 2xl:w-[11px] 2xl:h-[11px] text-terminal-cyan flex-shrink-0" aria-hidden />
                      {skill.name}
                    </li>
                  );
                })}
              </ul>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
