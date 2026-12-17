smart-ai-portfolio/
├── LICENSE
├── README.md
├── Project-Structure.md
├── mise.toml
├── next-env.d.ts
├── next.config.mjs
├── package.json
├── postcss.config.js
├── prettier.config.js
├── tailwind.config.ts
├── tsconfig.json
├── vercel.json
├── docs/
│   └── gemini-models.md           # Gemini model benchmarks + fallback chain
├── public/
│   ├── icons/                     # Favicons
│   ├── og-image.png               # Link-preview image (Open Graph / X)
│   └── images/
│       ├── blogs/                 # Blog cover images
│       ├── me/                    # Profile photo
│       └── projects/              # Project screenshots
├── tools/
│   └── auto-blog/                 # /auto-blog skill tooling
│       ├── blog-skill.mjs         # research → draft → publish/reject pipeline
│       ├── generate-blog-images.mjs   # FLUX blog covers via Cloudflare Workers AI
│       ├── cover-kit/             # canvas fallback for blog covers (kit.js, scenes.js, render.html)
│       └── .last-run.json
└── src/
    ├── app/                       # Next.js App Router
    │   ├── api/chat/              # Gemini chat endpoint
    │   │   ├── route.ts           # Streaming endpoint, thinking caps
    │   │   ├── modelChain.ts      # Model order, wait limits, per-error cooldowns
    │   │   └── agentPrompt.ts     # System prompt + per-command context blocks
    │   ├── blog/
    │   │   ├── page.tsx           # Blog index
    │   │   └── [id]/page.tsx      # Single post
    │   ├── layout.tsx             # Root layout + SEO metadata
    │   ├── page.tsx               # Home page
    │   ├── robots.ts              # robots.txt (uses seoConfig.siteUrl)
    │   ├── sitemap.ts             # sitemap.xml (uses seoConfig.siteUrl)
    │   ├── globals.css            # Global styles & CSS variables
    │   ├── icon.svg
    │   ├── favicon.ico
    │   └── favicon-32x32.png
    ├── components/
    │   ├── AIChatButton.tsx       # Floating chat launcher
    │   ├── Navbar.tsx
    │   ├── Footer.tsx
    │   ├── MarkdownContent.tsx
    │   ├── TableOfContents.tsx
    │   ├── ThemeProvider.tsx
    │   ├── ThemeToggle.tsx
    │   ├── chat/                  # Chatbot UI (AgentChat, AgentInput, AgentMessage, QuickActions)
    │   ├── sections/              # Page sections (Hero, Products, Skills, Agentic, Experience, Blog, CTA)
    │   ├── terminal/              # Terminal-style UI (CommandPrompt, TerminalWindow, TypingText)
    │   ├── blog/                  # BlogList
    │   └── ui/                    # Reusable primitives (button, dialog, input, label, AnimatedCard)
    ├── config/                    # Portfolio configuration (re-exported via index.ts)
    │   ├── personal.ts
    │   ├── projects.ts
    │   ├── experience.ts
    │   ├── education.ts
    │   ├── skills.ts
    │   ├── social.ts
    │   ├── ai.ts                  # Slash commands, easter eggs
    │   ├── content.ts             # Hero copy
    │   ├── background.ts          # Chatbot-only background
    │   ├── seo.ts                 # SEO + Open Graph / X card metadata
    │   ├── types.ts
    │   └── index.ts
    ├── content/
    │   └── posts/                 # Markdown blog posts in dated folders
    │       ├── 2026-05-12/ … 2026-06-23/
    │       └── drafts/            # Work-in-progress posts
    ├── lib/
    │   ├── icons.ts               # Icon lookup for skills, tech, socials
    │   └── utils.ts
    ├── utils/
    │   └── markdown.ts            # Frontmatter parsing + post loading
    └── react-syntax-highlighter.d.ts
