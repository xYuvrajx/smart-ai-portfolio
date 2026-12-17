// Generates blog cover images and saves them to public/images/blogs/<postId>.<ext>
//
// Provider chain (each tried twice before falling back):
//   1. Cloudflare Workers AI — flux-2-dev   (FREE plan, ~5K neurons per max-quality cover)
//   2. Cloudflare Workers AI — flux-1-schnell (fast, lower fidelity)
// If both fail (e.g. the daily neuron quota is used up), the existing cover is kept
// untouched; draw one with tools/auto-blog/cover-kit instead.
// (Gemini was dropped: the free-tier key cannot generate images at all — verified
//  400 "paid plans only" for Imagen, 429 quota limit:0 for Gemini image models.)
//
// Hand-tuned prompts in PROMPT_OVERRIDES give by far the best covers: describe one
// concrete physical scene that tells the post's story (objects interacting, a sense
// of scale, often a tiny human figure), not abstract symbols. Posts without an
// override fall back to a prompt derived from their frontmatter.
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
// Fallback model used only when flux-2-dev fails (e.g. Cloudflare outage). flux-1-schnell
// is a fast distilled model: JSON body, steps capped at 8, no negative_prompt/guidance.
// Lower fidelity, but it honors 16:9 width/height and stays on-brand.
const SCHNELL_MODEL = "@cf/black-forest-labs/flux-1-schnell";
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

// JSON POST helper (flux-1-schnell takes a JSON body, not multipart).
function requestJson(urlStr, body, timeoutMs = 180000) {
  return new Promise((resolve, reject) => {
    const url = new URL(urlStr);
    const payload = Buffer.from(JSON.stringify(body), "utf8");
    const req = https.request(
      {
        method: "POST",
        hostname: url.hostname,
        path: url.pathname + url.search,
        headers: {
          Authorization: `Bearer ${CF_TOKEN}`,
          "Content-Type": "application/json",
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
    "A colossal monolith shaped like a giant checkmark, made of polished golden glass, towering over a dark reflective floor; its surface is densely etched with millions of microscopic glowing emerald lines like an endless wall of machine-written proof; a single vertical beam of emerald light pierces straight through it with small luminous pearl-like orbs strung along the beam; at its base a lone tiny human silhouette looks up at it, dwarfed by its scale and unable to read it; volumetric mist, dramatic rim lighting, awe and mystery" +
    STYLE,
  "6-3-billion-gone-in-20-minutes":
    "A massive circular steel bank vault door blasted open in a dark futuristic vault hall, a torrent of thousands of plain unmarked glowing golden coins pouring out through the opening and streaming away into the darkness like a river of light with motion blur, a translucent holographic stopwatch ring hovering above with its hand sweeping fast, sparks and metal debris in the air, cool cyan rim light on the brushed steel and a warm orange glow spilling from inside the vault, cinematic low angle, sense of speed and loss" +
    STYLE,
  "an-ai-says-the-equations-of-water-can-break":
    "A swirling vortex of luminous water and light spiralling into a single blinding white-hot point where the fluid tears apart into shards of glowing droplets, as if the laws of physics are breaking at the center; elegant streamlines of cyan and emerald liquid curling around it, splashes frozen mid-air, deep dark ocean-blue background, macro photography feel, awe and tension" +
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
  // Max-quality fields first. The model's input schema isn't published, so if the
  // extra quality knobs (negative_prompt/guidance) are rejected with a 400, fall
  // back to the proven-safe field set rather than losing the cover. A 400 costs no
  // neurons, so this retry is free insurance — never a wasted generation.
  const full = {
    prompt,
    negative_prompt: NEGATIVE_PROMPT,
    width: String(IMG_WIDTH),
    height: String(IMG_HEIGHT),
    steps: String(IMG_STEPS),
    guidance: String(IMG_GUIDANCE),
  };
  const safe = { prompt, width: String(IMG_WIDTH), height: String(IMG_HEIGHT), steps: "30" };

  let r = await requestMultipart(url, full);
  if (r.status === 400) {
    console.log(`  (quality params rejected: ${r.buf.toString("utf8").slice(0, 120)} — retrying with safe params)`);
    r = await requestMultipart(url, safe);
  }
  if (r.status !== 200) throw new Error(`HTTP ${r.status}: ${r.buf.toString("utf8").slice(0, 200)}`);
  return extractImage(r);
}

async function genCloudflareSchnell(prompt) {
  const url = `https://api.cloudflare.com/client/v4/accounts/${CF_ACCOUNT}/ai/run/${SCHNELL_MODEL}`;
  // schnell caps steps at 8 and ignores guidance/negative_prompt; it does honor 16:9 w/h.
  const r = await requestJson(url, {
    prompt,
    width: IMG_WIDTH,
    height: IMG_HEIGHT,
    steps: Math.min(8, IMG_STEPS),
  });
  if (r.status !== 200) throw new Error(`HTTP ${r.status}: ${r.buf.toString("utf8").slice(0, 200)}`);
  return extractImage(r);
}

function buildProviders() {
  const list = [];
  if (CF_ACCOUNT && CF_TOKEN) {
    list.push({ label: `cloudflare:${CF_MODEL.split("/").pop()}`, gen: (p) => genCloudflare(p) });
    list.push({ label: `cloudflare:${SCHNELL_MODEL.split("/").pop()}`, gen: (p) => genCloudflareSchnell(p) });
  } else {
    console.log("• Cloudflare not configured (set CLOUDFLARE_ACCOUNT_ID + CLOUDFLARE_API_TOKEN in .env.local) — will use local fallback.");
  }
  return list;
}

// ---- main ------------------------------------------------------------------
function existingCover(id) {
  for (const ext of COVER_EXTS) {
    const f = path.join(OUT_DIR, `${id}.${ext}`);
    if (fs.existsSync(f)) return f;
  }
  // legacy location used by the original template posts
  const legacy = path.join(ROOT, "public", "images", `${id}.png`);
  if (fs.existsSync(legacy)) return legacy;
  return null;
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const argv = process.argv.slice(2);
  const force = argv.includes("--force");
  const ids = argv.filter((a) => !a.startsWith("--"));
  const targets = ids.length ? ids : allPostSlugs();

  const providers = buildProviders();
  console.log(`Providers in order: ${providers.map((p) => p.label).join(" -> ") || "(none — will use local fallback)"}\n`);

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
    for (const prov of providers) {
      for (let attempt = 1; attempt <= 2 && !saved; attempt++) {
        try {
          const buf = await prov.gen(prompt);
          const ext = detectExt(buf);
          // remove any stale cover with a different extension first
          for (const e of COVER_EXTS) fs.rmSync(path.join(OUT_DIR, `${id}.${e}`), { force: true });
          const out = path.join(OUT_DIR, `${id}.${ext}`);
          fs.writeFileSync(out, buf);
          console.log(`  OK via ${prov.label} (attempt ${attempt}) -> public/images/blogs/${id}.${ext} [${(buf.length / 1024).toFixed(0)} KB]`);
          saved = true;
        } catch (e) {
          console.log(`  attempt ${attempt} via ${prov.label} failed: ${e.message}`);
        }
      }
      if (saved) break;
      console.log(`  ${prov.label} failed twice; trying next provider…`);
    }
    if (!saved) failed.push(id);
  }

  // Nothing is overwritten on failure: existing covers stay as they are.
  if (failed.length) {
    console.log(`\n--- no cover generated for: ${failed.join(", ")} (existing covers kept). If the daily quota is used up, try again tomorrow or draw one with tools/auto-blog/cover-kit. ---`);
  }

  console.log("\nDone.");
}

main().catch((e) => {
  console.error("❌ FATAL:", e);
  process.exit(1);
});
