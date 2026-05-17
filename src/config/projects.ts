import type { Project } from "./types";

export const projects: Project[] = [
  {
    name: "Social Media Workflow Automation",
    description: "Engineered a low-code workflow automation system using n8n to handle complex scheduling and publishing logic across multiple accounts via Meta's Graph API. Scaled one account to 12K+ followers organically.",
    status: "active",
    url: "https://github.com/xYuvrajx",
    tech: ["n8n", "Meta Graph API", "Raspberry Pi", "Google Sheets"],
    image: "/images/projects/n8n-desktop.png",
  },
  {
    name: "Personal Portfolio",
    description: "Developed a responsive personal web platform featuring custom interactions and API integrations to showcase technical capabilities and projects.",
    status: "active",
    url: "https://chaudhari-yuvraj.web.app/",
    tech: ["JavaScript", "HTML5/CSS3", "Firebase", "EmailJS"],
    image: "/images/projects/portfolio-desktop.png",
  },
  {
    name: "IRCTC Clone",
    description: "Prototyped a comprehensive web application for managing train schedules and complex booking workflows.",
    status: "active",
    url: "https://github.com/xYuvrajx/IRCTC-Clone",
    tech: ["ReactJS", "Firebase", "Tailwind CSS"],
    image: "/images/projects/irctc-desktop.png",
  },
  {
    name: "Job Portal",
    description: "Built a full-stack platform to modernize the recruitment process, implementing complex data filtering criteria and secure JWT authentication.",
    status: "active",
    url: "https://github.com/xYuvrajx/Job-Portal",
    tech: ["NodeJS", "Express", "MongoDB", "JWT"],
    image: "/images/projects/jobportal-desktop.png",
  }
];
