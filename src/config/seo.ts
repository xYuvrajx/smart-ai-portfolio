import type { SEOConfig } from "./types";
import { personalInfo } from "./personal";

const shortDescription =
  "Software Engineer working across Ruby on Rails, React, MongoDB and Elasticsearch. Projects, experience and an AI chatbot that answers questions about his work.";

export const seoConfig: SEOConfig = {
  siteName: `${personalInfo.fullName} Portfolio`,
  siteUrl: "https://yuvraj-chaudhari.vercel.app",
  description:
    "Software Engineer at AlmaConnect working across Ruby on Rails, React, MongoDB and Elasticsearch. Side projects in Java/Spring Boot and Next.js.",
  keywords: [
    personalInfo.fullName,
    "Software Engineer",
    "Full-Stack Engineer",
    "Backend Engineer",
    "Ruby on Rails",
    "React",
    "Java",
    "Spring Boot",
    "TypeScript",
    "Next.js",
    "Node.js",
    "MongoDB",
    "Elasticsearch",
    "PostgreSQL",
    "Redis",
    "Kafka",
    "Docker",
    "OpenAI API",
  ],
  author: {
    name: personalInfo.fullName,
    url: personalInfo.website,
  },
  openGraph: {
    locale: "en_US",
    title: `${personalInfo.fullName} - ${personalInfo.title}`,
    description: shortDescription,
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: `${personalInfo.fullName} - ${personalInfo.title} portfolio`,
      },
    ],
  },
  twitter: {
    title: `${personalInfo.fullName} - ${personalInfo.title}`,
    description: shortDescription,
    images: ["/og-image.png"],
    creator: "@yuvraj_4903",
  },
};
