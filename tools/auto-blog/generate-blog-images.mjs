// Generates blog cover images and saves them to public/images/blogs/<postId>.<ext>
//
// Model: FLUX (flux-2-dev) on Cloudflare Workers AI, free plan, ~5K neurons per cover
// (~2 covers/day). Each cover is tried twice; if both fail (usually the daily quota),
// nothing is written and the existing cover stays as it is.
//
// Prompts: a hand-written scene per post in PROMPT_OVERRIDES, plus the shared STYLE.
// What works (the seatbelt cover is the reference): one clever visual metaphor made
// of 2-3 everyday objects, one of them breaking, shot like a clean studio product
// render (dark seamless floor, soft reflection, lots of empty space, glass, neon
// edges and brushed silver). Avoid "epic/cinematic/colossal/explosion" wording and
// busy scenes: FLUX turns those into cluttered fantasy posters. Posts without an
// override get a prompt built from their title, description and category.
//
// Usage:
//   node tools/auto-blog/generate-blog-images.mjs                # all posts missing a cover
//   node tools/auto-blog/generate-blog-images.mjs <postId> ...   # specific posts
//   node tools/auto-blog/generate-blog-images.mjs --force        # regenerate even if a cover exists
import fs from "fs";
import path from "path";
import https from "https";

const ROOT = process.cwd();
const POSTS_DIR = path.join(ROOT, "src", "content", "posts");
const OUT_DIR = path.join(ROOT, "public", "images", "blogs");
const COVER_EXTS = ["png", "jpg", "jpeg", "webp"];

// ---- env -------------------------------------------------------------------
function loadEnv() {
  const env = { ...process.env };
  try {
    const txt = fs.readFileSync(path.join(ROOT, ".env.local"), "utf8");
    for (const line of txt.split("\n")) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m && env[m[1]] === undefined) env[m[1]] = m[2].replace(/^["']|["']$/g, "");
    }
  } catch {}
  return env;
}
const ENV = loadEnv();
const CF_ACCOUNT = (ENV.CLOUDFLARE_ACCOUNT_ID || "").trim();
const CF_TOKEN = (ENV.CLOUDFLARE_API_TOKEN || "").trim();

// Image model + quality settings. flux-2-dev is the best model on the account; it
// requires multipart/form-data and returns JSON {result:{image:<base64>}}.
// Tuned for MAX quality (verified against the model's input schema):
//   steps 50    = the cap; biggest reliable quality lever (more diffusion detail)
//   guidance 3.5= modest bump over the 2.5 default for stronger prompt adherence.
//                 NOTE: do NOT push toward the 10 max — high guidance over-cooks FLUX.
//   1280x720    = proven-safe 16:9 (covers the 800px display incl. 2x retina).
//   negative_prompt suppresses the gibberish-text / watermark / artifact failure mode.
// Cost scales with steps x pixels; ~50 steps @ 1280x720 ≈ 5K neurons (est) on the
// 10K/day free plan. All overridable via env (e.g. BLOG_IMG_WIDTH=1600) to spend
// more budget on a sharper image — bump resolution, never guidance.
const CF_MODEL = "@cf/black-forest-labs/flux-2-dev";
const IMG_WIDTH = Number(process.env.BLOG_IMG_WIDTH) || 1280;
const IMG_HEIGHT = Number(process.env.BLOG_IMG_HEIGHT) || 720;
const IMG_STEPS = Number(process.env.BLOG_IMG_STEPS) || 50;
const IMG_GUIDANCE = Number(process.env.BLOG_IMG_GUIDANCE) || 3.5;
const NEGATIVE_PROMPT =
  "text, words, letters, numbers, captions, labels, watermark, signature, logo, ui text, blurry, lowres, low quality, jpeg artifacts, distorted, deformed, extra limbs, duplicate, oversaturated";

// ---- https helper ----------------------------------------------------------
function detectExt(buf) {
  if (buf.length > 8 && buf[0] === 0x89 && buf[1] === 0x50) return "png";
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8) return "jpg";
  if (buf.length > 12 && buf.toString("ascii", 8, 12) === "WEBP") return "webp";
  return "png";
}

// Build a multipart/form-data body (flux-2 models require this, not JSON).
function multipartBody(fields, boundary) {
  let s = "";
  for (const [k, v] of Object.entries(fields)) {
    s += `--${boundary}\r\nContent-Disposition: form-data; name="${k}"\r\n\r\n${v}\r\n`;
  }
  return Buffer.from(s + `--${boundary}--\r\n`, "utf8");
}

function requestMultipart(urlStr, fields, timeoutMs = 180000) {
  return new Promise((resolve, reject) => {
    const url = new URL(urlStr);
    const boundary = "----cfform" + process.hrtime.bigint().toString(36);
    const payload = multipartBody(fields, boundary);
    const req = https.request(
      {
        method: "POST",
        hostname: url.hostname,
        path: url.pathname + url.search,
        headers: {
          Authorization: `Bearer ${CF_TOKEN}`,
          "Content-Type": `multipart/form-data; boundary=${boundary}`,
          "Content-Length": payload.length,
        },
        timeout: timeoutMs,
      },
      (res) => {
        const chunks = [];
        res.on("data", (d) => chunks.push(d));
        res.on("end", () =>
          resolve({ status: res.statusCode, ct: res.headers["content-type"] || "", buf: Buffer.concat(chunks) }),
        );
      },
    );
    req.on("error", reject);
    req.on("timeout", () => req.destroy(new Error("request timeout")));
    req.write(payload);
    req.end();
  });
}

// ---- prompt building -------------------------------------------------------
const STYLE =
  ", modern editorial tech illustration, dark charcoal background, neon emerald-green and cyan accent lighting, subtle grid and circuit motifs, cinematic depth and glow, highly detailed, widescreen 16:9 composition. IMPORTANT: contains absolutely no text, no words, no letters, no numbers, no captions, no labels, no UI text, no logos, no watermark, no signage of any kind — purely abstract glowing shapes and light";

// Hand-tuned prompts win over auto-derivation when present.
const PROMPT_OVERRIDES = {
  "the-agentic-browser-shipped-before-its-seatbelt":
    "A luminous abstract browser window frame at the center with glowing data streams flowing autonomously through it like an agent in motion, a translucent shield and padlock of light fractured and breaking apart at one edge to signal a security gap, an unbuckled glowing seatbelt-like strap of light trailing loose across the frame, visual tension between smooth automation and exposed risk" +
    STYLE,
  "the-riemann-hypothesis-might-be-solved-nobody-understands-the-proof":
    "A sealed cube of frosted glass resting on a dark seamless studio floor, a glowing emerald checkmark inside it visible only as a soft blur through the frost, a silver magnifying glass lying beside the cube, cyan neon edge light on the glass, soft reflection on the floor, lots of empty dark space, minimal premium 3D product render" +
    STYLE,
  "6-3-billion-gone-in-20-minutes":
    "A sleek glass hourglass standing on a dark seamless studio floor, filled not with sand but with tiny glowing silver coins, its lower bulb cracked open with coins spilling out across the floor and fading into the dark, a few glass shards suspended mid-air to one side, emerald and cyan neon edge light on the glass, soft reflection on the floor, lots of empty dark space, minimal premium 3D product render" +
    STYLE,
  "an-ai-says-the-equations-of-water-can-break":
    "A single large drop of water frozen in mid-air above a dark seamless studio floor, perfectly clear like glass, with a crack running through it and a few shards breaking off one side, a faint emerald neon wireframe grid on the floor beneath, cyan rim light, soft reflection, lots of empty dark space, minimal premium 3D product render" +
    STYLE,
  "rise-of-ai-agents":
    "A glowing humanoid AI assistant formed from light and flowing data, working autonomously at a futuristic command terminal surrounded by floating holographic panels, with interconnected luminous nodes representing many autonomous agents collaborating" +
    STYLE,
  "betting-on-the-web-in-2026":
    "An elegant abstract representation of the modern web: a single luminous empty browser window frame at the center (blank screen, no text), with glowing light streams flowing outward to many small blank glowing rounded rectangles arranged like a constellation, a softly glowing wireframe globe of interconnected glowing lines and dots in the background" +
    STYLE,
  "how-ai-changed-the-way-i-code":
    "A software developer silhouette at a sleek desk collaborating with a glowing AI copilot, lines of source code floating on transparent screens, a human hand and a digital hand of light meeting in the middle, symbolizing human and AI pair programming" +
    STYLE,
};

// Posts may be flat or nested in date folders — find a post's .md by slug.
// The `drafts/` subtree is the unpublished workspace and is always skipped.
function findPostFile(id) {
  const stack = [POSTS_DIR];
  while (stack.length) {
    const dir = stack.pop();
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) { if (e.name !== "drafts") stack.push(full); }
      else if (e.name === `${id}.md`) return full;
    }
  }
  return null;
}

// List every published post slug under POSTS_DIR (recursively, skipping drafts).
function allPostSlugs() {
  const out = [];
  const stack = [POSTS_DIR];
  while (stack.length) {
    const dir = stack.pop();
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) { if (e.name !== "drafts") stack.push(full); }
      else if (e.name.endsWith(".md")) out.push(e.name.replace(/\.md$/, ""));
    }
  }
  return out;
}

function frontmatter(id) {
  const file = findPostFile(id);
  if (!file) return {};
  const raw = fs.readFileSync(file, "utf8");
  const m = raw.match(/^---\n([\s\S]*?)\n---/);
  const data = {};
  if (m) {
    for (const line of m[1].split("\n")) {
      const kv = line.match(/^(\w+):\s*(.*)$/);
      if (kv) data[kv[1]] = kv[2].trim().replace(/^["']|["']$/g, "");
    }
  }
  return data;
}

function promptFor(id) {
  if (PROMPT_OVERRIDES[id]) return PROMPT_OVERRIDES[id];
  const fm = frontmatter(id);
  const subject = [fm.title, fm.description].filter(Boolean).join(". ");
  const theme = fm.category ? ` Theme: ${fm.category}.` : "";
  return `Editorial blog cover illustration that visually represents: ${subject}.${theme}${STYLE}`;
}

// ---- providers -------------------------------------------------------------
function extractImage(r) {
  // flux-2-dev returns JSON {result:{image:<base64>}}; some models return raw bytes.
  if (r.ct.includes("json") || r.buf[0] === 0x7b) {
    const b64 = JSON.parse(r.buf.toString("utf8"))?.result?.image;
    if (!b64) throw new Error(`no image in response: ${r.buf.toString("utf8").slice(0, 160)}`);
    return Buffer.from(b64, "base64");
  }
  return r.buf;
}

async function genCloudflare(prompt) {
  const url = `https://api.cloudflare.com/client/v4/accounts/${CF_ACCOUNT}/ai/run/${CF_MODEL}`;
  const r = await requestMultipart(url, {
    prompt,
    negative_prompt: NEGATIVE_PROMPT,
    width: String(IMG_WIDTH),
    height: String(IMG_HEIGHT),
    steps: String(IMG_STEPS),
    guidance: String(IMG_GUIDANCE),
  });
  if (r.status !== 200) throw new Error(`HTTP ${r.status}: ${r.buf.toString("utf8").slice(0, 200)}`);
  return extractImage(r);
}

// ---- main ------------------------------------------------------------------
function existingCover(id) {
  for (const ext of COVER_EXTS) {
    const f = path.join(OUT_DIR, `${id}.${ext}`);
    if (fs.existsSync(f)) return f;
  }
  return null;
}

async function main() {
  if (!CF_ACCOUNT || !CF_TOKEN) {
    console.error("Cloudflare is not configured: set CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN in .env.local.");
    process.exit(1);
  }
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const argv = process.argv.slice(2);
  const force = argv.includes("--force");
  const ids = argv.filter((a) => !a.startsWith("--"));
  const targets = ids.length ? ids : allPostSlugs();
  const label = CF_MODEL.split("/").pop();

  const failed = [];
  for (const id of targets) {
    if (!force && existingCover(id)) {
      console.log(`• ${id}: cover already exists, skipping (use --force to regenerate)`);
      continue;
    }
    if (!findPostFile(id)) {
      console.log(`• ${id}: no such post, skipping`);
      continue;
    }
    console.log(`\n=== ${id} ===`);
    const prompt = promptFor(id);
    let saved = false;
    for (let attempt = 1; attempt <= 2 && !saved; attempt++) {
      try {
        const buf = await genCloudflare(prompt);
        const ext = detectExt(buf);
        // remove any stale cover with a different extension first
        for (const e of COVER_EXTS) fs.rmSync(path.join(OUT_DIR, `${id}.${e}`), { force: true });
        fs.writeFileSync(path.join(OUT_DIR, `${id}.${ext}`), buf);
        console.log(`  OK via ${label} (attempt ${attempt}) -> public/images/blogs/${id}.${ext} [${(buf.length / 1024).toFixed(0)} KB]`);
        saved = true;
      } catch (e) {
        console.log(`  attempt ${attempt} via ${label} failed: ${e.message}`);
      }
    }
    if (!saved) failed.push(id);
  }

  // Nothing is overwritten on failure: existing covers stay as they are.
  if (failed.length) {
    console.log(`\n--- no cover generated for: ${failed.join(", ")} (existing covers kept). If the daily quota is used up, try again tomorrow. ---`);
  }

  console.log("\nDone.");
}

main().catch((e) => {
  console.error("❌ FATAL:", e);
  process.exit(1);
});
