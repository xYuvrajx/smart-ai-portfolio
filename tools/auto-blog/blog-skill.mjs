// Deterministic helpers for the auto-blog skill. Model-driven steps (research,
// drafting) live in the SKILL.md; this script handles state + file moves so they
// are reliable and repeatable.
//
// Commands:
//   node tools/auto-blog/blog-skill.mjs status               # last-run + research window (JSON)
//   node tools/auto-blog/blog-skill.mjs mark-run             # record that research ran now
//   node tools/auto-blog/blog-skill.mjs publish <draftPath>  # move a draft into src/content/posts/<date>/<slug>.md
//   node tools/auto-blog/blog-skill.mjs reject <draftPath>   # archive a draft to src/content/un-published/
import fs from "fs";
import path from "path";

const ROOT = process.cwd();
const POSTS = path.join(ROOT, "src", "content", "posts");
// Drafts live inside the posts tree (posts/drafts/<date>/) so they're reviewable
// on the frontend during local dev. On selection, drafts are either published
// (moved to posts/<date>/) or rejected (moved to content/un-published/).
const DRAFTS = path.join(POSTS, "drafts");
const UNPUBLISHED = path.join(ROOT, "src", "content", "un-published");
// Run-tracking state lives next to the tools (git-tracked), NOT inside drafts/,
// so deleting the drafts workspace never wipes the "when did I last run" memory.
const STATE = path.join(ROOT, "tools", "auto-blog", ".last-run.json");

const todayStr = () => new Date().toISOString().slice(0, 10);

function readState() {
  try {
    return JSON.parse(fs.readFileSync(STATE, "utf8"));
  } catch {
    return {};
  }
}

function writeState(st) {
  fs.mkdirSync(path.dirname(STATE), { recursive: true });
  fs.writeFileSync(STATE, JSON.stringify(st, null, 2) + "\n");
}

function cmdStatus() {
  const st = readState();
  const last = st.lastRun || null;
  let sinceDays = 30; // first run: look back a month
  if (last) {
    sinceDays = Math.max(1, Math.round((Date.now() - new Date(last).getTime()) / 86400000));
  }
  const out = {
    lastRun: last,
    today: todayStr(),
    sinceDays,
    windowLabel: last
      ? `since ${new Date(last).toISOString().slice(0, 10)} (${sinceDays} days ago)`
      : "no previous run — default to the last 30 days",
    draftDir: path.relative(ROOT, path.join(DRAFTS, todayStr())),
  };
  console.log(JSON.stringify(out, null, 2));
}

function cmdMarkRun() {
  const st = readState();
  st.lastRun = new Date().toISOString();
  st.history = st.history || [];
  st.history.push({ ranAt: st.lastRun });
  writeState(st);
  console.log(`marked research run at ${st.lastRun}`);
}

function parseDate(raw) {
  const m = raw.match(/^---\n([\s\S]*?)\n---/);
  if (m) {
    const d = m[1].match(/date:\s*["']?(\d{4}-\d{2}-\d{2})/);
    if (d) return d[1];
  }
  return todayStr();
}

// Move a draft into a new posts/<date>/ folder → it goes live.
function cmdPublish(draftPath) {
  if (!draftPath || !fs.existsSync(draftPath)) {
    console.error(`❌ ERROR: draft not found: ${draftPath}`);
    process.exit(1);
  }
  const raw = fs.readFileSync(draftPath, "utf8");
  const date = parseDate(raw);
  const slug = path.basename(draftPath, ".md");
  const targetDir = path.join(POSTS, date);
  fs.mkdirSync(targetDir, { recursive: true });
  const target = path.join(targetDir, `${slug}.md`);
  fs.writeFileSync(target, raw);
  if (path.resolve(draftPath) !== path.resolve(target)) fs.rmSync(draftPath);
  console.log(JSON.stringify({ slug, date, published: path.relative(ROOT, target) }, null, 2));
}

// Move a draft into content/un-published/ → archived, never shown.
function cmdReject(draftPath) {
  if (!draftPath || !fs.existsSync(draftPath)) {
    console.error(`❌ ERROR: draft not found: ${draftPath}`);
    process.exit(1);
  }
  const raw = fs.readFileSync(draftPath, "utf8");
  const slug = path.basename(draftPath, ".md");
  fs.mkdirSync(UNPUBLISHED, { recursive: true });
  const target = path.join(UNPUBLISHED, `${slug}.md`);
  fs.writeFileSync(target, raw);
  if (path.resolve(draftPath) !== path.resolve(target)) fs.rmSync(draftPath);
  console.log(JSON.stringify({ slug, rejected: path.relative(ROOT, target) }, null, 2));
}

const [cmd, arg] = process.argv.slice(2);
if (cmd === "status") cmdStatus();
else if (cmd === "mark-run") cmdMarkRun();
else if (cmd === "publish") cmdPublish(arg);
else if (cmd === "reject") cmdReject(arg);
else {
  console.error("❌ usage: blog-skill.mjs <status|mark-run|publish <draftPath>|reject <draftPath>>");
  process.exit(1);
}
