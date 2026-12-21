# Smart Portfolio

> **Live:** [yuvraj-chaudhari.vercel.app](https://yuvraj-chaudhari.vercel.app)

Personal portfolio of **Yuvraj Chaudhari**, Software Engineer. A terminal-style, single-screen site built with Next.js and TypeScript, with a streaming Gemini chatbot that answers questions about his work, projects, skills and experience.

- Main portfolio: [chaudhari-yuvraj.web.app](https://chaudhari-yuvraj.web.app/)
- LinkedIn: [yuvraj--chaudhari](https://www.linkedin.com/in/yuvraj--chaudhari)
- GitHub: [xYuvrajx](https://github.com/xYuvrajx)
- Resume: [Google Drive](https://drive.google.com/file/d/1nRJpJM9WObagIH6sGXjWP7LS7g7Wx-mi/view)

## What's on the site

- **Hero**: name, rotating role, location, contact and social links.
- **Projects**: Payments Platform, Feature Flag Platform, Smart Portfolio (this site), Social Media Workflow Automation and his earlier portfolio, with live and source links.
- **Skills**: the resume's categories (Languages; Frameworks & Libraries; Data & Infrastructure; AI & Tools) as icon chips.
- **Terminal card**: a short animated summary of his stack and work, plus the AI tools he uses.
- **Experience & Education**: timeline of roles and his degree.
- **Blog**: Markdown posts in dated folders (`src/content/posts/<date>/`), rendered at `/blog` and `/blog/[id]`, with cover images in `public/images/blogs/<slug>.jpg`.
- **AI chat widget**: a chatbot (below): a floating panel on wider screens, full screen on phones.

## How the chatbot works

The chat endpoint is `src/app/api/chat/route.ts`; the system prompt is built in `src/app/api/chat/agentPrompt.ts`.

- **Structured context injection.** The portfolio data in `src/config/` (profile, skills, experience, projects, education, links, plus extra detail that isn't shown on the site) is written into the system prompt on every request, and the model answers only from that data. There is no retrieval step, vector database or embeddings.
- **Slash commands** (`/skills`, `/projects`, `/experience`, `/education`, `/blog`, `/hire`) expand into a full question; all but `/skills` also add a focused block of context or formatting rules for that answer. A few easter eggs reply without calling the model.
- **Request limits.** The route keeps only user and assistant text messages (the latest 20, each cut to 4,000 characters), so a caller can't add a `system` message or send a huge history.
- **Model fallback chain.** Replies stream from Google Gemini through the Vercel AI SDK. Models are tried in order of answer quality. An error that comes back fast (quota, rate limit, a quick overload) moves to the next model at once. The three best models are slower, so together they get 6 seconds to start answering; after that the route jumps to the fast models, each with its own short wait (2.5-5 seconds, set from its measured speed); the last model left gets 10 seconds, since there's nothing else to switch to. A model that failed is skipped on later messages: until the daily quota resets (midnight Pacific) after a daily-quota error, or for a short while after other errors. Each model's thinking is capped. The order and limits are in `src/app/api/chat/modelChain.ts`; benchmarks are in [`docs/gemini-models.md`](docs/gemini-models.md).
- **Chat UI** (`src/components/chat/`). On screens at least 640 px wide and 500 px tall the chat is a floating, resizable panel; on smaller screens (phones, either way up) it fills the screen, fits the area above the keyboard, and the back button closes it. Replies keep the question in view while they stream, a failed reply shows one error line with a Retry button, and a Stop button ends a reply early. The breakpoint is the `chat-panel:` variant in `tailwind.config.ts`.

## Tech stack

- **Framework**: Next.js 15 (App Router), React 18, TypeScript
- **Styling**: Tailwind CSS with CSS variables for light/dark themes, Framer Motion for animation
- **Chatbot**: Vercel AI SDK (`ai`, `@ai-sdk/google`, `useChat` on the client) with Google Gemini
- **Icons and UI**: Lucide React icons, Radix UI primitives
- **Blog**: React Markdown with GFM, Gray Matter frontmatter, React Syntax Highlighter, `reading-time`
- **Hosting and analytics**: Vercel, Vercel Analytics
- **Blog tooling**: `tools/auto-blog/` scripts for drafting, publishing and archiving posts; blog covers come from FLUX on Cloudflare Workers AI (`generate-blog-images.mjs`)

## Prerequisites

- Node.js 18.18 or later (required by Next.js 15.5)
- npm
- A [Google AI Studio](https://aistudio.google.com/app/apikey) API key for the chatbot
- _(Optional)_ A Cloudflare account with Workers AI, only for generating blog cover images

## Quick start

1. **Clone the repository**
   ```bash
   git clone https://github.com/xYuvrajx/smart-ai-portfolio.git
   cd smart-ai-portfolio
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables** in `.env.local` at the project root:
   ```bash
   # Required: Google Gemini powers the chatbot
   GOOGLE_GENERATIVE_AI_API_KEY=your-google-ai-key

   # Optional: only for blog cover images (FLUX on Cloudflare Workers AI)
   CLOUDFLARE_ACCOUNT_ID=your-cloudflare-account-id
   CLOUDFLARE_API_TOKEN=your-cloudflare-api-token
   ```

4. **Start the dev server**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

## Configuration

All content lives in TypeScript files in `src/config/` (re-exported from `src/config/index.ts`):

- `personal.ts`: name, email, location, availability, summary and pitch
- `experience.ts`: roles, resume bullets and extra `details` for the chatbot
- `projects.ts`: projects with links, tech, images and extra `details` for the chatbot
- `skills.ts`: skill categories in resume order
- `education.ts`: degree and coursework
- `background.ts`: chatbot-only background (skills in depth, working style, fundamentals)
- `social.ts`: social links (icon names resolved in `src/lib/icons.ts`)
- `content.ts`: hero copy
- `ai.ts`: chatbot slash commands, easter eggs and the starter questions shown in an empty chat
- `seo.ts`: SEO, Open Graph and X card metadata
- `types.ts`: shared config types

Icons for skills, tech badges, skill categories and social links are mapped in `src/lib/icons.ts` (Lucide icons, with a generic symbol where there is no brand logo).

## Environment variables

| Variable | Required | Description |
|----------|----------|-------------|
| `GOOGLE_GENERATIVE_AI_API_KEY` | Yes | Google Gemini API key for the chatbot |
| `CLOUDFLARE_ACCOUNT_ID` | No | Cloudflare account ID for blog cover images |
| `CLOUDFLARE_API_TOKEN` | No | Cloudflare Workers AI token for blog cover images |

> These are server-side variables. Do not prefix them with `NEXT_PUBLIC_`.

## Scripts

- `npm run dev`: start the development server
- `npm run build`: build for production
- `npm run start`: start the production server
- `npm run lint`: run ESLint

## Project structure

```
src/
├── app/                       # Next.js App Router
│   ├── api/chat/              # Gemini chat API (route.ts + agentPrompt.ts)
│   ├── blog/                  # Blog list + [id] post pages
│   ├── layout.tsx             # Root layout + SEO metadata
│   ├── page.tsx               # Home page (bento grid)
│   ├── robots.ts / sitemap.ts # SEO routes
│   └── globals.css            # Global styles & CSS variables
├── components/
│   ├── chat/                  # Chatbot UI (AgentChat, AgentInput, …)
│   ├── sections/              # Page sections (Hero, Products, Skills, …)
│   ├── terminal/              # Terminal-style UI components
│   ├── blog/                  # Blog list
│   └── ui/                    # Reusable UI primitives
├── config/                    # Portfolio content (see Configuration)
├── content/posts/             # Markdown blog posts (dated folders)
├── lib/                       # Icons and utility helpers
└── utils/                     # Markdown helpers
```

## License

MIT. See [LICENSE](LICENSE).
