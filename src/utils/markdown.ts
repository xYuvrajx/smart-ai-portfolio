import fs from 'fs/promises';
import path from 'path';
import matter from 'gray-matter';
import readingTime from 'reading-time';

const postsDirectory = path.join(process.cwd(), 'src/content/posts');

// posts can be nested in date folders (posts/2026-05-30/slug.md); the id is the file name, not the path
// drafts/ is read only outside production, to preview drafts locally; files starting with _ are notes, not posts
async function walkPostFiles(dir: string): Promise<string[]> {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map(async (entry) => {
      if (entry.name === 'drafts' && process.env.NODE_ENV === 'production') return [];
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

export async function getPostData(id: string): Promise<PostContent | null> {
  const fullPath = (await walkPostFiles(postsDirectory)).find(
    (f) => path.basename(f, '.md') === id,
  );
  if (!fullPath) return null;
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

export async function getAllPostIds(): Promise<{ id: string }[]> {
  const filePaths = await walkPostFiles(postsDirectory);
  return filePaths.map((fullPath) => ({
    id: path.basename(fullPath, '.md'),
  }));
}

export interface Heading {
  id: string;
  text: string;
  offset: number;
}

// MarkdownContent finds a heading's id by its offset in the post
export function getHeadings(content: string): Heading[] {
  const slugs: string[] = [];
  return [...content.matchAll(/^## (.+)$/gm)].map((match) => {
    const text = match[1].replace(/[*`]/g, '').trim();
    const slug = text.toLowerCase().replace(/\s+/g, '-').replace(/[^\p{L}\p{M}\p{N}_-]/gu, '');
    const repeats = slugs.filter((s) => s === slug).length;
    slugs.push(slug);
    return { id: repeats ? `${slug}-${repeats + 1}` : slug, text, offset: match.index };
  });
}
