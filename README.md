# Smart Portfolio with AI Integration 🚀

> **Live:** [yuvraj-chaudhari.vercel.app](https://yuvraj-chaudhari.vercel.app)

A modern, terminal-inspired portfolio website built with Next.js 15, featuring an AI-powered chatbot and a responsive, animated layout. The chatbot runs on Google Gemini through the Vercel AI SDK, with a multi-model fallback chain for resilience and slash commands for guided exploration.

## Key Features

- **AI-powered Chatbot**: Streaming, terminal-style assistant that answers questions about Yuvraj's work. Powered by Google Gemini via the Vercel AI SDK, with config-driven context injection (no external vector DB required).
- **Model Fallback Chain**: The chat API tries a chain of Gemini models in order and fails over on quota/transient errors, stacking each model's free daily quota for reliability.
- **Slash Commands & Easter Eggs**: Type commands like `/projects`, `/experience`, `/skills`, `/education`, `/blog`, or `/hire` to inject focused context, plus hidden easter eggs.
- **Terminal Aesthetic**: Developer-focused design with terminal-inspired UI, typing animations, and command-style interactions.
- **Global Theming**: Centralized CSS variable system with full dark/light mode support across all components.
- **Blog System**: Markdown-based blog with reading-time estimation, syntax highlighting, and a table of contents. Posts live in dated folders under `src/content/posts/`.
- **Configurable Content**: All portfolio data (personal info, projects, skills, experience, education, social links) is managed through TypeScript config files in `src/config/`.

## Tech Stack

- **Framework**: Next.js 15 with App Router
- **Language**: TypeScript
- **Styling**: Tailwind CSS with CSS variables for theming
- **Animations**: Framer Motion
- **AI/ML**:
  - Vercel AI SDK (`ai`) for streaming chat
  - `@ai-sdk/google` for Google Gemini models
  - `@ai-sdk/react` (`useChat`) on the client
  - Cloudflare Workers AI for blog cover-image generation (optional, used by tooling)
- **UI Components**:
  - Radix UI primitives (Dialog, Label, Slot)
  - Lucide React icons
  - Custom terminal-style components
- **Content**:
  - React Markdown with GFM support
  - Gray Matter for frontmatter parsing
  - React Syntax Highlighter for code blocks
  - `reading-time` for read-time estimates
- **Analytics**: Vercel Analytics

## Portfolio Sections

1. **Hero**: Personal introduction with animated role typing, availability status, and CTA buttons
2. **Products/Projects**: Showcase of featured projects with images, tech stack, and status badges
3. **Skills**: Categorized skill display (Frontend, Backend, Database, AI/ML)
4. **Agentic / AI Capabilities**: Highlights of AI/ML expertise and interests
5. **Experience**: Professional timeline with role details and technologies
6. **Blog**: Latest blog posts with category filtering
7. **CTA**: Contact section with email and social links
8. **AI Chat Widget**: Floating chatbot for interactive portfolio exploration

## Prerequisites

- Node.js 18.18 or later (required by Next.js 15.5)
- npm or yarn package manager
- Git
- [Google AI Studio](https://aistudio.google.com/app/apikey) API key (for the chatbot)
- _(Optional)_ Cloudflare account with Workers AI access — only needed for generating blog cover images

## Quick Start

1. **Clone the Repository**
   ```bash
   git clone https://github.com/xYuvrajx/smart-ai-portfolio.git
   cd smart-ai-portfolio
   ```

2. **Install Dependencies**
   ```bash
   npm install
   ```

3. **Set Up Environment Variables**

   Create a `.env.local` file in the project root:

   ```bash
   # Required — Google Gemini powers the chatbot
   GOOGLE_GENERATIVE_AI_API_KEY=your-google-ai-key

   # Optional — only for blog cover-image generation via Cloudflare Workers AI
   CLOUDFLARE_ACCOUNT_ID=your-cloudflare-account-id
   CLOUDFLARE_API_TOKEN=your-cloudflare-api-token
   ```

4. **Start Development Server**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) to view the site.

## Configuration

All portfolio content is managed through TypeScript config files in `src/config/` (re-exported from `src/config/index.ts`):

- `personal.ts` - Name, email, location, availability status
- `projects.ts` - Featured projects with descriptions and tech stack
- `experience.ts` - Work history and timeline
- `education.ts` - Educational background
- `skills.ts` - Skill categories and proficiency levels
- `social.ts` - Social media links
- `ai.ts` - AI capabilities display, slash commands, and easter eggs
- `content.ts` - Hero and section copy
- `about.ts` - About / bio content
- `seo.ts` - SEO metadata
- `types.ts` - Shared config types

## How the Chatbot Works

The chat endpoint lives at `src/app/api/chat/route.ts`:

- The system prompt is built in `src/app/api/chat/agentPrompt.ts` from the config files.
- A slash command (e.g. `/projects`, `/blog`) injects an additional, focused context block so normal chats stay lightweight.
- Requests stream through a fallback chain of Gemini models — on a quota (429) error it fails over to the next model immediately; on a transient error it retries the same model before moving on.

No external vector database, embeddings, or migration step is required.

## Blog

Blog posts are Markdown files stored in dated folders under `src/content/posts/` (with a `drafts/` subfolder for work in progress). Frontmatter is parsed with Gray Matter, and pages are rendered at `/blog` and `/blog/[id]`.

## Environment Variables Reference

| Variable | Required | Description |
|----------|----------|-------------|
| `GOOGLE_GENERATIVE_AI_API_KEY` | Yes | Google Gemini API key powering the chatbot |
| `CLOUDFLARE_ACCOUNT_ID` | No | Cloudflare account ID for blog cover-image generation |
| `CLOUDFLARE_API_TOKEN` | No | Cloudflare Workers AI token for blog cover-image generation |

> **Note**: These are server-side variables. Do NOT prefix with `NEXT_PUBLIC_` as they contain sensitive keys.

## Build for Production

```bash
npm run build
npm run start
```

## Available Scripts

- `npm run dev` - Start the development server
- `npm run build` - Build for production
- `npm run start` - Start the production server
- `npm run lint` - Run ESLint

## Project Structure

```
src/
├── app/                       # Next.js App Router
│   ├── api/chat/              # Gemini chat API (route.ts + agentPrompt.ts)
│   ├── blog/                  # Blog list + [id] post pages
│   ├── layout.tsx             # Root layout
│   ├── page.tsx               # Home page
│   ├── robots.ts / sitemap.ts # SEO routes
│   └── globals.css            # Global styles & CSS variables
├── components/
│   ├── chat/                  # AI chatbot UI (AgentChat, AgentInput, …)
│   ├── sections/              # Page sections (Hero, Skills, Experience, …)
│   ├── terminal/              # Terminal-style UI components
│   ├── blog/                  # Blog list components
│   └── ui/                    # Reusable UI primitives
├── config/                    # Portfolio configuration files
├── content/posts/             # Markdown blog posts (dated folders)
├── lib/                       # Utility helpers
└── utils/                     # Markdown helpers
```

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
