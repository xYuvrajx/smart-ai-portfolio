import type { Project } from "./types";

export const projects: Project[] = [
  {
    name: "Social Media Workflow Automation",
    description: "Engineered an automation system using n8n to handle complex scheduling and publishing logic across multiple accounts via Meta's Graph API.",
    status: "active",
    url: "https://github.com/xYuvrajx",
    githubUrl: "https://github.com/xYuvrajx",
    metrics: "Scaled one account to 12K+ followers organically with fault-tolerant retries and Telegram/Email alerting.",
    tech: ["n8n", "Meta Graph API", "Raspberry Pi", "Google Sheets"],
    image: "/images/projects/n8n-desktop.png",
  },
  {
    name: "Personal Portfolio",
    description: "Developed a responsive personal web platform featuring custom interactions and API integrations to showcase technical capabilities and projects.",
    status: "active",
    url: "https://chaudhari-yuvraj.web.app/",
    metrics: "Integrated EmailJS and Google Analytics for live contact and visitor insights.",
    tech: ["JavaScript", "HTML5/CSS3", "Firebase", "EmailJS"],
    image: "/images/projects/portfolio-desktop.png",
  },
  {
    name: "IRCTC Clone",
    description: "Prototyped a comprehensive web application for managing train schedules and complex booking workflows.",
    status: "active",
    url: "https://github.com/Yuvraj049/IRCTC-Clone",
    githubUrl: "https://github.com/Yuvraj049/IRCTC-Clone",
    metrics: "Demonstrated scalable state management across complex multi-step booking flows.",
    tech: ["ReactJS", "Firebase", "Tailwind CSS"],
    image: "/images/projects/irctc-desktop.png",
  },
  {
    name: "Job Portal",
    description: "Built a full-stack platform to modernize the recruitment process, implementing complex data filtering criteria and secure JWT authentication.",
    status: "active",
    url: "https://job-portal-rho-five.vercel.app/",
    githubUrl: "https://github.com/xYuvrajx/Job-Portal",
    metrics: "Secure JWT auth with applicant/enterprise route separation and advanced filtering.",
    tech: ["NodeJS", "Express", "MongoDB", "JWT"],
    image: "/images/projects/jobportal-desktop.png",
  }
];
