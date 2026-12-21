import { LucideIcon } from "lucide-react";

// Personal Information
export interface PersonalInfo {
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  location: {
    city: string;
    country: string;
    display: string;
  };
  title: string;
  availability: {
    status: "available" | "busy" | "unavailable";
    message: string;
    openToRoles?: string[];
    locationFlexibility?: string;
  };
  resumeUrl: string;
  profileImage: string;
  website: string;
  summary: string;
  /** 2-3 first-person positioning statements ("why hire me") for the AI agent. */
  pitch?: string[];
}

// SEO Configuration
export interface SEOConfig {
  siteName: string;
  siteUrl: string;
  description: string;
  keywords: string[];
  author: {
    name: string;
    url: string;
  };
  openGraph: {
    type: string;
    locale: string;
    title: string;
    description: string;
    images: {
      url: string;
      width: number;
      height: number;
      alt: string;
    }[];
  };
  twitter: {
    card: string;
    title: string;
    description: string;
    images: string[];
    creator: string;
  };
}

// Project
export interface Project {
  name: string;
  description: string;
  status: "active" | "building" | "planned";
  /** Primary link (always set): hosted/live demo, or the repo when there's no demo. */
  url?: string;
  /** Source code repository link. */
  githubUrl?: string;
  /** Headline outcome or metric for this project. */
  metrics?: string;
  tech: string[];
  image?: string;
  /** More depth for the AI chatbot (not shown on the site). */
  details?: string[];
}

// Experience
export interface Experience {
  id: string;
  company: string;
  companyUrl?: string;
  role: string;
  period: string;
  startDate: string;
  endDate: string;
  location: string;
  description: string;
  achievements: string[];
  tech: string[];
  type: "fulltime" | "freelance" | "contract" | "internship";
  /** More depth for the AI chatbot (not shown on the site). */
  details?: string[];
}

// Education
export interface Education {
  id: string;
  institution: string;
  institutionUrl?: string;
  degree: string;
  field?: string;
  startDate: string;
  endDate: string;
  description: string;
  tech?: string[];
  period?: string;
  location?: string;
}

// Background for the AI chatbot only (not shown on the site)
export interface Background {
  /** Skills with context: where and how he has used them. */
  skillsInDepth: string[];
  /** How he works day to day. */
  workingStyle: string[];
  /** Computer-science fundamentals he has studied. */
  fundamentals: string[];
  /** What he has been learning, and when. */
  learning: string[];
  /** Older and smaller projects, not shown as cards on the site. */
  otherProjects: string[];
}

// Certification
export interface Certification {
  name: string;
  issuer?: string;
  date: string;
  description: string;
}

// Skill (its icon comes from getTechIcon() in src/lib/icons.ts)
export interface Skill {
  name: string;
  /** Optional self-rating (0-100). Not shown on the site. */
  level?: number;
}

// Skill Category
export interface SkillCategory {
  name: string;
  /** Lucide icon name, resolved by getIcon() in src/lib/icons.ts. */
  icon: string;
  skills: Skill[];
}

// Social Link
export interface SocialLink {
  name: string;
  url: string;
  username: string;
  /** Lucide icon name, resolved by getIcon() in src/lib/icons.ts. */
  icon: string;
}

// Slash Command
export interface SlashCommand {
  description: string;
  query: string;
}

// Easter Egg
export interface EasterEgg {
  trigger: string;
  response: string;
}

// AI Configuration
export interface AIConfig {
  slashCommands: Record<string, SlashCommand>;
  easterEggs: Record<string, string>;
  /** Starter questions shown as buttons in the empty chat. */
  suggestedQuestions: string[];
  systemPromptName: string;
}

// Hero Content
export interface HeroContent {
  greeting: string;
  roles: string[];
  description: string;
  ctaButtons: {
    primary: {
      text: string;
      href: string;
      icon: string;
    };
    secondary?: {
      text: string;
      href: string;
      icon: string;
    };
  };
}
