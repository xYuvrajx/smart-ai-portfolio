import type { Experience } from "./types";

export const experiences: Experience[] = [
  {
    id: "almaconnect-2025",
    company: "AlmaConnect",
    role: "Software Engineer",
    period: "Jan 2025 – Present",
    startDate: "Jan 2025",
    endDate: "Present",
    location: "Remote",
    description:
      "Designed and deployed GenAI/LLM-led automation solutions using OpenAI GPT to process thousands of daily RSS feeds, dynamically matching and scoring data against enterprise prospect databases, reducing manual review time by 80% and enabling real-time alerts.",
    achievements: [
      "Architected and optimized distributed data pipelines and background job systems handling 100+ tasks via MongoDB and Elasticsearch.",
      "Executed database indexing strategies that accelerated system throughput by 60% and cut query latency by 40%.",
      "Developed scalable ETL workflows integrating AWS S3 for multi-step CSV/Excel data ingestion, eliminating 80% of manual data entry while instrumenting Mixpanel to capture critical user behavior analytics.",
      "Collaborated directly with enterprise client institutes to understand legacy constraints and integration needs, building custom, responsive networking platforms from scratch to modernize their digital infrastructure."
    ],
    tech: ["RoR", "ReactJS", "Elasticsearch", "MongoDB"],
    type: "fulltime",
  },
  {
    id: "concept-infoway-2024",
    company: "Concept Infoway",
    role: "Summer Intern",
    period: "May 2024 – Jul 2024",
    startDate: "May 2024",
    endDate: "Jul 2024",
    location: "Ahmedabad, India",
    description:
      "Built and integrated robust frontend components for React-based enterprise applications, ensuring rapid prototyping and seamless application state management.",
    achievements: [
      "Built and integrated robust frontend components for React-based enterprise applications.",
      "Conducted extensive unit testing using Jest to maintain production-grade reliability.",
      "Optimized core web performance metrics guided by Lighthouse audits."
    ],
    tech: ["ReactJS", "Jest", "Lighthouse"],
    type: "internship",
  }
];
