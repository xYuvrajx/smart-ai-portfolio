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
    ],
    locationFlexibility: "Open to work in India or globally",
  },
  resumeUrl: "https://drive.google.com/file/d/1nRJpJM9WObagIH6sGXjWP7LS7g7Wx-mi/view?usp=sharing",
  profileImage: "/images/me/profile.png",
  website: "https://chaudhari-yuvraj.web.app/",
  summary:
    "Full-stack developer based in India passionate about building accessible web apps that users love. Experienced in GenAI/LLM-led automation solutions, complex data pipelines, and responsive React applications.",
  pitch: [
    "I'm a problem solver first — I dig into the real constraint before writing code, and I stay forward-looking, spotting where a new technology genuinely fits into an existing system and integrating it cleanly instead of chasing hype.",
    "I work across the whole stack, from React UIs to distributed background jobs on MongoDB and Elasticsearch, and I optimize for performance, not just features — 60% higher throughput and 40% lower query latency at AlmaConnect.",
    "I move fast with modern tooling (Claude Code, Cursor, n8n) without skipping the fundamentals — Jest tests, Lighthouse audits, and fault-tolerant integrations. For example, integrating OpenAI GPT into a production pipeline to cut manual review time by 80%.",
  ],
};
