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

/**
 * Icons referenced by name from config (skill category `icon`, social link
 * `icon`). Add an entry here when a config file uses a new icon name.
 */
const namedIcons: Record<string, LucideIcon> = {
  // Skill categories
  Code2,
  Layers,
  Server,
  Brain,
  // Social links
  Github,
  Linkedin,
  Mail,
  Globe,
  FileText,
};

/** Resolve an icon name from config to a Lucide component. */
export function getIcon(name: string, fallback: LucideIcon = ExternalLink): LucideIcon {
  return namedIcons[name] ?? fallback;
}

/**
 * Icon for each skill / tech badge, keyed by lower-cased name. Lucide has no
 * brand logos for these, so each gets the closest generic symbol.
 */
const techIcons: Record<string, LucideIcon> = {
  // Languages
  ruby: Gem,
  javascript: Braces,
  java: Coffee,
  typescript: FileCode2,
  sql: Table,
  "c++": Binary,

  // Frameworks & libraries
  "ruby on rails": TrainTrack,
  react: Atom,
  "spring boot": Leaf,
  "node.js": Hexagon,
  "next.js": AppWindow,
  express: Server,
  "tailwind css": Wind,
  "vercel ai sdk": Triangle,

  // Data & infrastructure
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

  // Project / work tech
  "raspberry pi": Cpu,
  "google sheets": Sheet,
  "meta graph api": Share2,
  mixpanel: ChartColumn,
  jest: FlaskConical,
  lighthouse: Gauge,
  jwt: KeyRound,
  "html5/css3": Code,
  emailjs: Mail,

  // Coursework
  dsa: Network,
  dbms: Database,
  cs: Cpu,
};

/** Icon for a skill or tech badge; falls back to a generic code icon. */
export function getTechIcon(name: string): LucideIcon {
  return techIcons[name.trim().toLowerCase()] ?? Code2;
}
