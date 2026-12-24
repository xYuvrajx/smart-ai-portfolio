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
  /** 2-3 first-person "why hire me" statements for the chatbot */
  pitch?: string[];
}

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
    title: string;
    description: string;
    images: string[];
    creator: string;
  };
}

export interface Project {
  name: string;
  description: string;
  status: "active" | "building" | "planned";
  /** live demo, or the repo when there is no demo */
  url?: string;
  githubUrl?: string;
  metrics?: string;
  tech: string[];
  image?: string;
  /** extra detail for the chatbot, not shown on the site */
  details?: string[];
}

export interface Experience {
  id: string;
  company: string;
  role: string;
  period: string;
  startDate: string;
  endDate: string;
  location: string;
  description: string;
  achievements: string[];
  tech: string[];
  type: "fulltime" | "freelance" | "contract" | "internship";
  /** extra detail for the chatbot, not shown on the site */
  details?: string[];
}

export interface Education {
  id: string;
  institution: string;
  degree: string;
  field?: string;
  startDate: string;
  endDate: string;
  description: string;
  tech?: string[];
  period?: string;
  location?: string;
}

// for the chatbot only, not shown on the site
export interface Background {
  skillsInDepth: string[];
  workingStyle: string[];
  fundamentals: string[];
  learning: string[];
  otherProjects: string[];
}

// icon comes from getTechIcon() in src/lib/icons.ts
export interface Skill {
  name: string;
}

export interface SkillCategory {
  name: string;
  /** Lucide icon name, resolved by getIcon() in src/lib/icons.ts */
  icon: string;
  skills: Skill[];
}

export interface SocialLink {
  name: string;
  url: string;
  username: string;
  /** Lucide icon name, resolved by getIcon() in src/lib/icons.ts */
  icon: string;
}

export interface SlashCommand {
  query: string;
}

export interface AIConfig {
  slashCommands: Record<string, SlashCommand>;
  easterEggs: Record<string, string>;
  suggestedQuestions: string[];
}

export interface HeroContent {
  greeting: string;
  roles: string[];
  description: string;
}
