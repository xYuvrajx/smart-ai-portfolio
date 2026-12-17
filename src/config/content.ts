import type { HeroContent } from "./types";
import { personalInfo } from "./personal";

export const heroContent: HeroContent = {
  greeting: "Hi, I'm",
  roles: ["Software Engineer", "Full-Stack Engineer", "Backend Engineer"],
  description:
    "Software engineer based in India, passionate about building reliable software that users love.",
  ctaButtons: {
    primary: {
      text: "View Resume",
      href: personalInfo.resumeUrl,
      icon: "FileText",
    },
  },
};
