import {
  AppWindow,
  Atom,
  Binary,
  Bot,
  Braces,
  Brain,
  ChartColumn,
  Code,
  Code2,
  Coffee,
  Cog,
  Container,
  Cpu,
  Cylinder,
  Database,
  ExternalLink,
  FileCode2,
  FileText,
  Flame,
  FlaskConical,
  Gauge,
  Gem,
  GitBranch,
  Github,
  Globe,
  Hexagon,
  KeyRound,
  Layers,
  Leaf,
  Linkedin,
  Mail,
  MemoryStick,
  Network,
  Plug,
  Search,
  Server,
  Share2,
  Sheet,
  Sparkle,
  Sparkles,
  Table,
  Terminal,
  TrainTrack,
  Triangle,
  Waypoints,
  Wind,
  Workflow,
  type LucideIcon,
} from "lucide-react";

// icons that config refers to by name; a new icon name needs an entry here
const namedIcons: Record<string, LucideIcon> = {
  // skill categories
  Code2,
  Layers,
  Server,
  Brain,
  // social links
  Github,
  Linkedin,
  Mail,
  Globe,
  FileText,
};

export function getIcon(name: string, fallback: LucideIcon = ExternalLink): LucideIcon {
  return namedIcons[name] ?? fallback;
}

// keyed by lower-cased name; Lucide has no brand logos, these are the closest generic icons
const techIcons: Record<string, LucideIcon> = {
  // languages
  ruby: Gem,
  javascript: Braces,
  java: Coffee,
  typescript: FileCode2,
  sql: Table,
  "c++": Binary,

  // frameworks & libraries
  "ruby on rails": TrainTrack,
  react: Atom,
  "spring boot": Leaf,
  "node.js": Hexagon,
  "next.js": AppWindow,
  express: Server,
  "tailwind css": Wind,
  "vercel ai sdk": Triangle,

  // data & infrastructure
  mongodb: Database,
  elasticsearch: Search,
  postgresql: Cylinder,
  pgvector: Network,
  redis: MemoryStick,
  kafka: Waypoints,
  docker: Container,
  sidekiq: Cog,
  firebase: Flame,

  // AI & tools
  "openai api": Sparkles,
  gemini: Sparkle,
  "claude code": Terminal,
  codex: Bot,
  mcp: Plug,
  n8n: Workflow,
  git: GitBranch,

  // project / work tech
  "raspberry pi": Cpu,
  "google sheets": Sheet,
  "meta graph api": Share2,
  mixpanel: ChartColumn,
  jest: FlaskConical,
  lighthouse: Gauge,
  jwt: KeyRound,
  "html5/css3": Code,
  emailjs: Mail,

  // coursework
  dsa: Network,
  dbms: Database,
  cs: Cpu,
};

export function getTechIcon(name: string): LucideIcon {
  return techIcons[name.trim().toLowerCase()] ?? Code2;
}
