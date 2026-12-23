import type { Background } from "./types";

// Extra background for the AI chatbot, beyond the resume. Not shown on the site.
export const background: Background = {
  skillsInDepth: [
    "Daily at work: Ruby on Rails, React, MongoDB, Elasticsearch, Sidekiq and Redis, the OpenAI API, AWS S3, Mixpanel, Git and GitHub pull requests.",
    "Also used in production: TypeScript, PostgreSQL, React Native, Node.js and Express.",
    "Newer, since late 2026: Java and Spring Boot, learned by building three projects in December 2026 (the next three lines; each project's tech is separate).",
    "In the Feature Flag Platform: Spring Security, Spring Data JPA with Flyway, server-sent events, and publishing an SDK to Maven Central.",
    "In the Payments Platform: plain SQL with JdbcClient, row locking and idempotency keys for moving money, Kafka (an outbox relay publishing to Kafka, feeding HMAC-signed webhooks) and Redis rate limiting.",
    "In Docs Assistant: a RAG service with Gemini embeddings, pgvector similarity search and answers grounded in the retrieved text.",
    "In all three: Docker Compose for local databases, and GraalVM native images on a Linux VM built and deployed by GitHub Actions. The first two also have JUnit tests run locally (with Testcontainers in the Payments Platform).",
    "AI and automation tools: the OpenAI API, Gemini with the Vercel AI SDK, Claude Code, Codex, Cursor, MCP and n8n.",
  ],
  workingStyle: [
    "Plans before coding, keeps changes small, and wants evidence before calling something a bug.",
    "Uses AI coding tools (Claude Code, Codex) every day, with his own project rules and custom review and test workflows.",
    "His AI coding setup: Claude Code implements and a linked Codex session reviews and tests, with one git worktree per story, a plan before any code, and proof before calling something a bug. Around it he set up review and test skills for his work codebase, a tool that relays messages between Claude Code and Codex sessions, a small read-only MCP server, and scheduled headless runs that send reports to Telegram.",
    "Tests risky backend changes against a production-like copy of the database before shipping.",
    "In code review he digs into indexes, aggregations, Elasticsearch reindexing, N+1 queries, and Sidekiq retries and locks.",
  ],
  fundamentals: [
    "Core Java: OOP, collections, streams, exceptions and threads.",
    "System design basics: scaling, caching patterns, load balancing, sharding, CAP/PACELC and consistent hashing.",
    "Databases: ACID, isolation levels, indexing, SQL vs NoSQL and partitioning.",
    "API design and security: REST and gRPC, idempotency, rate-limiting algorithms, polling vs SSE vs WebSockets vs webhooks, sessions vs JWT, and CSRF.",
    "Data structures and algorithms, practised in C++ (hundreds of solved problems).",
  ],
  learning: [
    "August 2026: started Java (JDK 25, IntelliJ, small practice programs).",
    "September to November 2026: studied Java and Spring alongside a course, keeping his own notes in Notion: the JVM and bytecode, OOP, exceptions, threads, collections and streams, Maven, JDBC, servlets and JSP on Tomcat, Spring Boot vs Spring MVC, JPA vs Hibernate vs Spring Data, and CSRF vs JWT.",
    "December 2026: started Kafka basics on 7 December, set his sights on Java backend roles, planned the Feature Flag Platform, set up the project himself (Spring Initializr, Docker Compose, Flyway) and built it.",
    "December 2026: then built the Payments Platform (first commit on 18 December) with Spring Boot, PostgreSQL, Kafka and Redis.",
    "23 December 2026: built Docs Assistant, a RAG service that answers questions about both projects on their live sites.",
    "Now learning: microservices and distributed transactions (early days).",
  ],
  otherProjects: [
    "Smart Portfolio (2026): this site, with this chatbot. Built with Next.js 15, TypeScript, Tailwind CSS and Framer Motion on Vercel. It started on 17 May 2026 from an open-source Next.js template (medevs/smart-portfolio), which gave it the layout, terminal styling, themes, blog and first chat interface; he has since reworked the chatbot. Replies stream through the Vercel AI SDK from a chain of 7 Gemini models ordered by answer quality, moving to the next when one fails or is too slow to start. It uses structured context injection: his portfolio data goes into the system prompt on every request, with no retrieval or embeddings. It also has six slash commands and a Markdown blog. Live: https://yuvraj-chaudhari.vercel.app, GitHub: https://github.com/xYuvrajx/smart-ai-portfolio",
    "Social Media app (2025): an Instagram-style app with posts and stories, built to learn Rails 8. A Rails 8 API with MongoDB (Mongoid), JWT auth and Cloudinary image uploads, and a React frontend (Material UI, Mantine). GitHub: https://github.com/xYuvrajx/Social-Media",
    "Message Me (2025): a chatroom app built to learn Rails 8 (Turbo, Stimulus), with user sessions and messages. It does not push messages live (no real-time updates). GitHub: https://github.com/xYuvrajx/message_me",
    "KSI Code Alerts (2025): a FastAPI webhook subscribed to a YouTube channel's PubSubHubbub feed that sends a Telegram alert as soon as a new video is uploaded. No public repo.",
    "Notes (2025): a small React notes app. Live: https://notes-coral-alpha.vercel.app, GitHub: https://github.com/xYuvrajx/notes",
    "CineScout (2024): a movie and TV discovery site that brings a title's information into one place, built with React, Redux Toolkit, React Router and Axios. GitHub: https://github.com/xYuvrajx/CineScout (the live demo is no longer up).",
    "Excel Scanner (2024): a take-home assignment for Shipmnts that reads uploaded Excel files, built with Node.js, Express, Multer, the xlsx library, MongoDB and EJS. Live: https://shipmnts-seven.vercel.app, GitHub: https://github.com/xYuvrajx/shipmnts",
    "IRCTC Clone (2024): a train-ticket booking app inspired by IRCTC, with sign-up and login, train search and booking, a user dashboard, and ticket payment and cancellation. Built with React, Firebase, Flowbite/Tailwind CSS and a train-data API from RapidAPI. Live: https://travel-booking-c3dc1.web.app, GitHub: https://github.com/xYuvrajx/IRCTC-Clone",
    "Job Portal (2023): companies post job openings and applicants search and apply. Node.js, Express, MongoDB (Mongoose), JWT and bcrypt auth with sessions, and EJS views. Live: https://job-portal-rho-five.vercel.app, GitHub: https://github.com/xYuvrajx/Job-Portal",
    "MED.Ai (2023, university team project for the Software Engineering course): a disease-prediction web app for doctors with machine-learning models for cardiovascular disease and diabetes (XGBoost, Random Forest), built with Django and MySQL and tested with Selenium. He was the top committer (60 of 299 commits). GitHub: https://github.com/xYuvrajx/Disease-Diagnosis-and-Prediction",
    "DA-MART (2023, university database project): a PostgreSQL database design for an online grocery store covering customers, items, orders, vouchers, wishlists and carts, with schema diagrams. GitHub: https://github.com/xYuvrajx/DA-MART",
  ],
};
