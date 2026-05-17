import type { SkillCategory, VisualSkill } from "./types";

export const skillCategories: SkillCategory[] = [
  {
    name: "Languages",
    icon: "Code2",
    skills: [
      { name: "Ruby", level: 90 },
      { name: "JavaScript", level: 85 },
      { name: "C++", level: 90 },
      { name: "SQL", level: 85 },
    ],
  },
  {
    name: "Frameworks",
    icon: "Layout",
    skills: [
      { name: "Ruby on Rails", level: 90 },
      { name: "ReactJS", level: 85 },
      { name: "NodeJS", level: 80 },
      { name: "Tailwind", level: 80 },
    ],
  },
  {
    name: "Databases",
    icon: "Database",
    skills: [
      { name: "MongoDB", level: 90 },
      { name: "Elasticsearch", level: 85 },
      { name: "PostgreSQL", level: 85 },
      { name: "Firebase", level: 75 },
    ],
  },
  {
    name: "Tools",
    icon: "Brain",
    skills: [
      { name: "Claude Code", level: 90 },
      { name: "Cursor", level: 90 },
      { name: "n8n", level: 85 },
      { name: "Git", level: 90 },
    ],
  },
];

export const visualSkills: VisualSkill[] = [
  { name: "React", icon: "react", color: "#61DAFB" },
  { name: "Node.js", icon: "nodedotjs", color: "#339933" },
  { name: "Python", icon: "python", color: "#3776AB" },
  { name: "MongoDB", icon: "mongodb", color: "#47A248" },
  { name: "TypeScript", icon: "typescript", color: "#3178C6" },
  { name: "Tailwind", icon: "tailwindcss", color: "#06B6D4" },
];
