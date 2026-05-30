// File: utils/markdown.ts
import fs from 'fs/promises';
import path from 'path';
import matter from 'gray-matter';
import readingTime from 'reading-time';

const postsDirectory = path.join(process.cwd(), 'src/content/posts');

// Posts may live flat or nested in date folders (e.g. posts/2026-05-30/slug.md).
// Walk the tree and collect every .md file. The post `id` is always the file's
// slug (basename without .md), so URLs stay /blog/<slug> regardless of nesting.
//
// The `drafts/` subtree (posts/drafts/<date>/) IS included so unpublished drafts
// are reviewable on the frontend during local dev. drafts/ is gitignored, so it
// never exists in production — only published date folders ship. Files whose name
// starts with `_` (e.g. _overview.md research summaries) are skipped — not posts.
async function walkPostFiles(dir: string): Promise<string[]> {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map(async (entry) => {
      if (entry.isDirectory()) return walkPostFiles(path.join(dir, entry.name));
      if (!entry.name.endsWith('.md') || entry.name.startsWith('_')) return [];
      return [path.join(dir, entry.name)];
    }),
  );
  return nested.flat();
}

export interface PostData {
  id: string;
  date: string;
  title: string;
  readTime: string;
  tags: string[];
  category: string;
  description: string;
  author: string;
}

export interface PostContent extends PostData {
  content: string;
}

export async function getSortedPostsData(): Promise<PostData[]> {
  const filePaths = await walkPostFiles(postsDirectory);
  const allPostsData = await Promise.all(filePaths.map(async (fullPath) => {
    const id = path.basename(fullPath, '.md');
    const fileContents = await fs.readFile(fullPath, 'utf8');
    const matterResult = matter(fileContents);
    const readTime = readingTime(matterResult.content).text;
    return {
      id,
      readTime,
      ...(matterResult.data as Omit<PostData, 'id' | 'readTime'>),
    };
  }));
  return allPostsData
    .filter((post) => post.title && post.date) // drop any stray .md without real post frontmatter
    .sort((a, b) => (a.date < b.date ? 1 : -1));
}

export async function getPostData(id: string): Promise<PostContent> {
  const fullPath = (await walkPostFiles(postsDirectory)).find(
    (f) => path.basename(f, '.md') === id,
  );
  if (!fullPath) throw new Error(`Post not found: ${id}`);
  const fileContents = await fs.readFile(fullPath, 'utf8');
  const matterResult = matter(fileContents);
  const readTime = readingTime(matterResult.content).text;

  return {
    id,
    content: matterResult.content,
    readTime,
    ...(matterResult.data as Omit<PostData, 'id' | 'readTime'>),
  };
}

export async function getAllPostIds(): Promise<{ params: { id: string } }[]> {
  const filePaths = await walkPostFiles(postsDirectory);
  return filePaths.map((fullPath) => ({
    params: {
      id: path.basename(fullPath, '.md'),
    },
  }));
}