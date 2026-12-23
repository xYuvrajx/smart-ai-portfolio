import type { Experience } from "./types";

export const experiences: Experience[] = [
  {
    id: "almaconnect-2025",
    company: "AlmaConnect",
    role: "Software Engineer",
    period: "Jan 2025 – Present",
    startDate: "Jan 2025",
    endDate: "Present",
    location: "Remote",
    description:
      "Full-stack work on AlmaConnect's products in Ruby on Rails, React, MongoDB and Elasticsearch: AI-agent publishing, a natural-language reporting interface, LLM-based news matching and high-throughput Rails/Sidekiq pipelines.",
    achievements: [
      "Architected and built an AI-powered publishing system with autonomous agents that publish 40K+ news articles monthly, reducing manual review by 82%. Implemented configurable publishing rules, scoped-token authentication, duplicate prevention, automated preflight checks and comprehensive audit trails.",
      "Engineered AI Reports, a natural-language interface (NLI) enabling users to segment 18M+ LinkedIn prospect profiles through conversational queries. Rebuilt the feature end to end for the company's CRM product using TypeScript and PostgreSQL, reducing LLM token usage by 45% with schema-driven prompts and caching.",
      "Developed and scaled an LLM-powered news pipeline that processes 900K+ RSS feeds daily, automating relevance scoring for 1.6M+ article matches against enterprise prospect databases.",
      "Optimized high-throughput Rails/Sidekiq pipelines over 28M+ prospect records in MongoDB and Elasticsearch: redesigned newsfeed loading around preload services, precomputed prospect metrics via a zero-downtime migration, and unified aggregations into one query layer.",
      "Built an application-wide user activity tracking system with audit logging capturing changes to core records and Mixpanel integration to analyze user behavior, feature adoption and product engagement.",
      "Hardened platform security: closed an account-takeover path, secured exposed endpoints and patched a CVE.",
    ],
    tech: [
      "Ruby on Rails",
      "React",
      "MongoDB",
      "Elasticsearch",
      "Sidekiq",
      "OpenAI API",
      "TypeScript",
      "PostgreSQL",
      "Mixpanel",
    ],
    type: "fulltime",
    details: [
      "Joined AlmaConnect in January 2025 as a software engineering intern and became a full-time Software Engineer in August 2025.",
      "Products he works on: AlmaConnect News (almaconnect.news), a B2B news-intelligence product that matches news to a client's prospects and sends alerts and ready-to-share posts to their teams; the AlmaConnect alumni networking app; a second product built on TypeScript and PostgreSQL; a Chrome-extension scraper; and a React Native mobile app.",
      "Day-to-day stack: a Ruby on Rails API, React, MongoDB (Mongoid), Elasticsearch (Searchkick), Sidekiq with Redis, Clockwork for scheduled jobs, AWS S3, the OpenAI API, Mixpanel, New Relic and Bugsnag, plus CRM integrations (Salesforce, Blackbaud, Pipedrive).",
      "Has merged 343 pull requests across 8 repositories: the Rails API (196 PRs, 529 commits), the React web app (104 PRs, 219 commits), the alumni networking app (31 PRs), and a few each in the TypeScript/PostgreSQL product, the Chrome-extension scraper and the React Native app. About 70% of his commits are backend work; by lines changed it is roughly half backend, half frontend.",
      "AI-agent publishing: built the Publisher Agent API from scratch. It is a scoped-token API that lets an AI agent review a team's matched articles and publish or retract posts, with frozen time windows, duplicate guards, preflight checks, audit logs, snapshots, and limits on concurrency and page size. He also built the auto-publish rules behind it: a weekday window, a per-prospect daily cap and score thresholds, backed by a partial compound index.",
      "AI Reports: turns a plain-English question into Elasticsearch directory filters using the OpenAI API. He extended the filter service behind it, moved report logic into its own service, ran requests in parallel, let the AI trigger exports, and cut the prompt from about 4K to 2.2K tokens with a schema-driven prompt and prompt caching. He then ported it end to end to the TypeScript/PostgreSQL product, where most of the roughly 8K-line change was tests.",
      "Performance: fixed N+1 queries in the newsfeed with preload services, removed full-collection scans, added a counters collection for prospect metrics with compound and partial indexes, wrote a shared aggregation builder, and split the prospect code into five services.",
      "Prospect import: rebuilt CSV/Excel import with Excel support, faster parsing (reading headers only, downloading once, parsing in the browser) and a dry-run preview job that works in 5,000-row batches, counts new, updated and problem rows, and uploads a problems CSV to S3.",
      "Contact-email enrichment: moved it to Apollo.io with email verification and API-usage tracking, and brought back Sidekiq throttling, now used by 14 job classes.",
      "Alerts and monitoring: daily SEC-filing email alerts with company-name normalisation and entity detection; a weekly Slack alert when shareable articles from the top 2,000 RSS sources drop by 30% or more; a daily alert for unscheduled news queries; and change history for records.",
      "Data APIs: built an ops data API with JWT auth, an operating-hours gate and 429 responses above a concurrency limit, and hardened an internal data API with stored-data-only reads and field whitelists across 97 models.",
      "Also: security-hardening fixes (access checks, signed email links, input escaping, dependency CVE patches); a second Mixpanel project with session replay and about 41 server-side events, moving tracking from the frontend to the backend; a technical docs site with 60 flow pages; and upgrading the React Native app from 0.73 to 0.86 to get it back on the Play Store.",
      "Other products: XML RSS scraping and a GlobeNewswire integration in the Chrome-extension scraper, and features in the alumni networking app such as job postings, signup rules and policies.",
    ],
  },
  {
    id: "concept-infoway-2024",
    company: "Concept Infoway",
    role: "Summer Intern",
    period: "May 2024 – Jul 2024",
    startDate: "May 2024",
    endDate: "Jul 2024",
    location: "Ahmedabad, India",
    description:
      "Summer internship building React features for enterprise web apps.",
    achievements: [
      "Built React features for enterprise web apps with Jest tests; improved Core Web Vitals using Lighthouse.",
    ],
    tech: ["React", "Jest", "Lighthouse"],
    type: "internship",
    details: [
      "Official title: Trainee – React JS Developer, 23 May – 11 Jul 2024.",
    ],
  },
];
