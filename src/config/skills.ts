import type { SkillCategory } from "./types";

// same categories, order and skills as the resume
export const skillCategories: SkillCategory[] = [
  {
    name: "Languages",
    icon: "Code2",
    skills: [
      { name: "Ruby" },
      { name: "JavaScript" },
      { name: "Java" },
      { name: "TypeScript" },
      { name: "SQL" },
      { name: "C++" },
    ],
  },
  {
    name: "Frameworks & Libraries",
    icon: "Layers",
    skills: [
      { name: "Ruby on Rails" },
      { name: "React" },
      { name: "Spring Boot" },
      { name: "Node.js" },
      { name: "Next.js" },
    ],
  },
  {
    name: "Data & Infrastructure",
    icon: "Server",
    skills: [
      { name: "MongoDB" },
      { name: "Elasticsearch" },
      { name: "PostgreSQL" },
      { name: "Redis" },
      { name: "Kafka" },
      { name: "Docker" },
    ],
  },
  {
    name: "AI & Tools",
    icon: "Brain",
    skills: [
      { name: "OpenAI API" },
      { name: "Claude Code" },
      { name: "Codex" },
      { name: "MCP" },
    ],
  },
];
