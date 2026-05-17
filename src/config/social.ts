import { Github, Linkedin, Mail, Twitter, FileText } from "lucide-react";
import type { SocialLink } from "./types";

export const socialLinks: SocialLink[] = [
  {
    name: "GitHub",
    url: "https://github.com/xYuvrajx",
    username: "xYuvrajx",
    icon: "Github",
  },
  {
    name: "LinkedIn",
    url: "https://www.linkedin.com/in/yuvraj-chaudhari-/",
    username: "yuvraj-chaudhari-",
    icon: "Linkedin",
  },
  {
    name: "Email",
    url: "mailto:yuvrajchaudharipro@gmail.com",
    username: "yuvrajchaudharipro@gmail.com",
    icon: "Mail",
  },
  {
    name: "Website",
    url: "https://chaudhari-yuvraj.web.app/",
    username: "chaudhari-yuvraj.web.app",
    icon: "Globe", // Fallback for Website icon
  },
  {
    name: "Resume",
    url: "https://drive.google.com/file/d/1nRJpJM9WObagIH6sGXjWP7LS7g7Wx-mi/view?usp=sharing",
    username: "View Resume",
    icon: "FileText",
  },
];
