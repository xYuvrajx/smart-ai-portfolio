import type { PersonalInfo } from "./types";

export const personalInfo: PersonalInfo = {
  firstName: "Yuvraj",
  lastName: "Chaudhari",
  fullName: "Yuvraj Chaudhari",
  email: "yuvrajchaudharipro@gmail.com",
  location: {
    city: "Gandhinagar",
    country: "India",
    display: "India",
  },
  title: "Software Engineer",
  availability: {
    status: "available",
    message: "Available for work",
    openToRoles: [
      "Software Engineer",
      "Full-Stack Engineer",
      "Backend Engineer",
    ],
    locationFlexibility: "Open to work in India or globally",
  },
  resumeUrl: "https://drive.google.com/file/d/1nRJpJM9WObagIH6sGXjWP7LS7g7Wx-mi/view",
  profileImage: "/images/me/profile.png",
  website: "https://chaudhari-yuvraj.web.app/",
  summary:
    "Software Engineer at AlmaConnect (remote, Jan 2025 – present) working across Ruby on Rails, React, MongoDB and Elasticsearch. Built an AI-agent publishing system, a natural-language reporting interface and LLM-based news matching over large prospect datasets. Side projects in Java/Spring Boot and Next.js.",
  pitch: [
    "I'm a problem solver first — I dig into the real constraint before writing code, and I look for where a new technology genuinely fits into an existing system and integrate it cleanly instead of chasing hype.",
    "I work across the whole stack, from React UIs to Rails/Sidekiq pipelines over 28M+ prospect records in MongoDB and Elasticsearch, and I care about performance: preload services for the newsfeed, precomputed prospect metrics through a zero-downtime migration, and one shared query layer for aggregations.",
    "I ship AI features as dependable software: an AI-agent publishing system with scoped-token auth, duplicate-safe runs, preflight checks and audit trails that brought manual review down by 82%, and a natural-language reporting tool where schema-driven prompts and caching cut token usage by 45%.",
  ],
};
