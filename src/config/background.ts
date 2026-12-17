import type { Background } from "./types";

// Extra background for the AI chatbot, beyond the resume. Not shown on the site.
export const background: Background = {
  skillsInDepth: [
    "Daily at work: Ruby on Rails, React, MongoDB, Elasticsearch, Sidekiq and Redis, the OpenAI API, AWS S3, Mixpanel, Git and GitHub pull requests.",
    "Also used in production: TypeScript, PostgreSQL, React Native, Node.js and Express.",
    "Newer, since late 2026: Java and Spring Boot (Spring Security, JPA/JDBC, Flyway), server-sent events, Docker Compose, GitHub Actions CI/CD and publishing to Maven Central, learned by building the Feature Flag Platform.",
    "AI and automation tools: the OpenAI API, Gemini with the Vercel AI SDK, Claude Code, Codex, Cursor, MCP and n8n.",
  ],
  workingStyle: [
    "Plans before coding, keeps changes small, and wants evidence before calling something a bug.",
    "Uses AI coding tools (Claude Code, Codex) every day, with his own project rules and custom review and test workflows.",
    "Tests risky backend changes against a production-like copy of the database before shipping.",
    "In code review he digs into indexes, aggregations, Elasticsearch reindexing, N+1 queries, and Sidekiq retries and locks.",
  ],
  fundamentals: [
    "Core Java: OOP, collections, streams, exceptions and threads.",
    "System design basics: scaling, caching patterns, load balancing, sharding, CAP/PACELC and consistent hashing.",
    "Databases: ACID, isolation levels, indexing, SQL vs NoSQL and partitioning.",
    "API design and security: REST and gRPC, idempotency, rate-limiting algorithms, polling vs SSE vs WebSockets vs webhooks, sessions vs JWT, and CSRF.",
    "Data structures and algorithms, practised in C++.",
  ],
};
