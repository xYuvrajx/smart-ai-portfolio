import type { HeroContent } from "./types";
import { personalInfo } from "./personal";

export const heroContent: HeroContent = {
  greeting: "Hi, I'm",
  roles: [
    "Full Stack Developer",
    "Agentic Coder",
    "AI Engineer",
    "Problem Solver",
  ],
  description: `Building intelligent software with modern web technologies. Specializing in React, Next.js, and AI/ML integration.`,
  ctaButtons: {
    primary: {
      text: "View Resume",
      href: personalInfo.resumeUrl,
      icon: "FileText",
    },
  },
};
