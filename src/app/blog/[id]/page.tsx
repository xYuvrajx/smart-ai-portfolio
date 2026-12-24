import Image from "next/image";
import fs from "fs";
import path from "path";
import MarkdownContent from "@/components/MarkdownContent";
import TableOfContents from "@/components/TableOfContents";
import { notFound } from "next/navigation";
import { Metadata } from "next";
import { getSortedPostsData, getPostData, getAllPostIds, getHeadings } from "@/utils/markdown";
import Link from "next/link";
import { ArrowLeft, Calendar, Clock, Tag, User, Terminal } from "lucide-react";
import { personalInfo, seoConfig } from "@/config";

export const dynamicParams = false;

export async function generateStaticParams() {
  const paths = await getAllPostIds();
  return paths;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const postData = await getPostData(id);

  if (!postData) {
    return {
      title: "Post Not Found",
    };
  }

  const { title, description, date } = postData;
  const coverImage = getCoverImage(id);
  const images = coverImage ? [coverImage.url] : seoConfig.openGraph.images;
  return {
    title,
    description,
    alternates: { canonical: `/blog/${id}` },
    openGraph: {
      type: "article",
      siteName: seoConfig.siteName,
      title,
      description,
      url: `/blog/${id}`,
      publishedTime: date,
      images,
    },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

// covers are in /images/blogs; a post without one gets a CSS banner
function getCoverImage(id: string) {
  const coverExts = ["png", "jpg", "jpeg", "webp"];
  return coverExts
    .map((ext) => ({
      file: path.join(process.cwd(), "public", "images", "blogs", `${id}.${ext}`),
      url: `/images/blogs/${id}.${ext}`,
    }))
    .find((c) => fs.existsSync(c.file));
}

// the newest posts when nothing else is in the category
async function getMorePosts(currentPostId: string, category: string) {
  const allPosts = await getSortedPostsData();
  const otherPosts = allPosts.filter((post) => post.id !== currentPostId);
  const sameCategory = otherPosts.filter((post) => post.category === category);
  return (sameCategory.length > 0 ? sameCategory : otherPosts).slice(0, 3);
}

export default async function BlogPost({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const postData = await getPostData(id);

  if (!postData) {
    notFound();
  }

  const morePosts = await getMorePosts(id, postData.category);
  const coverImage = getCoverImage(id);
  const headings = getHeadings(postData.content);

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 pb-20">
      <div className="max-w-3xl mx-auto lg:mx-0">
        <Link href="/blog" className="inline-flex items-center gap-2 text-terminal-muted hover:text-terminal-green transition-colors py-1 mb-5 font-mono text-sm">
          <ArrowLeft size={16} /> <span>cd ~/blogs</span>
        </Link>

        <div className="flex items-center gap-2 mb-6 font-mono text-sm text-terminal-muted">
          <Terminal size={16} className="shrink-0 text-terminal-green" />
          <span className="min-w-0 [overflow-wrap:anywhere]">
            cat src/content/posts/<span className="text-terminal-cyan">{id}</span>.md
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_280px] gap-8">
        <div className="max-w-3xl mx-auto lg:mx-0 w-full">
          <h1 className="text-2xl md:text-3xl lg:text-4xl font-bold mb-6 text-terminal-text leading-tight">
            {postData.title}
          </h1>

          <div className="flex flex-wrap items-center gap-4 text-sm font-mono text-terminal-muted mb-8">
            <span className="flex items-center gap-1.5">
              <Calendar size={14} className="text-terminal-cyan" />
              {postData.date}
            </span>
            <span className="flex items-center gap-1.5">
              <Clock size={14} className="text-terminal-cyan" />
              {postData.readTime}
            </span>
            <span className="flex items-center gap-1.5">
              <Tag size={14} className="text-terminal-cyan" />
              {postData.category}
            </span>
            <span className="flex items-center gap-1.5">
              <User size={14} className="text-terminal-cyan" />
              {postData.author}
            </span>
          </div>

          {coverImage ? (
            <div className="relative aspect-video rounded-lg overflow-hidden border border-terminal-border mb-8">
              <Image
                src={coverImage.url}
                alt={postData.title}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 768px"
                className="object-cover"
              />
            </div>
          ) : (
            <div className="relative mb-8 flex h-48 flex-col items-center justify-center gap-2 overflow-hidden rounded-lg border border-terminal-border bg-gradient-to-br from-terminal-green/10 via-terminal-bg-alt to-terminal-cyan/10 px-6 text-center md:h-64">
              <span className="font-mono text-xs text-terminal-muted">
                <span className="text-terminal-green">~/posts</span> $ cat {id}.md
              </span>
              <span className="font-mono text-lg font-semibold text-terminal-text md:text-2xl">
                {postData.title}
              </span>
            </div>
          )}

          {/* mobile toc */}
          <div className="block lg:hidden mb-8">
            <TableOfContents headings={headings} className="bg-terminal-bg-alt p-4 rounded-lg border border-terminal-border" />
          </div>

          <article className="overflow-hidden">
            <MarkdownContent content={postData.content} />

            <div className="mt-12 pt-8 border-t border-terminal-border">
              <h3 className="text-lg font-semibold mb-4 text-terminal-text font-mono">
                # Tags
              </h3>
              <div className="flex flex-wrap gap-2">
                {postData.tags.map((tag) => (
                  <span
                    key={tag}
                    className="px-3 py-1 rounded-md text-sm font-mono
                               bg-terminal-bg-alt border border-terminal-border
                               text-terminal-cyan"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            {morePosts.length > 0 && (
              <div className="mt-12 pt-8 border-t border-terminal-border">
                <h3 className="text-lg font-semibold mb-4 text-terminal-text font-mono">
                  # More Posts
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {morePosts.map((post) => (
                    <Link
                      key={post.id}
                      href={`/blog/${post.id}`}
                      className="block p-4 rounded-lg border border-terminal-border
                                 bg-terminal-bg-alt/50 hover:border-terminal-green/50
                                 transition-colors"
                    >
                      <h4 className="font-semibold text-terminal-green mb-2 line-clamp-2">
                        {post.title}
                      </h4>
                      <p className="text-sm text-terminal-muted line-clamp-2">
                        {post.description}
                      </p>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-12 pt-8 border-t border-terminal-border">
              <h3 className="text-lg font-semibold mb-4 text-terminal-text font-mono">
                # Author
              </h3>
              <div className="flex items-center gap-4 p-4 rounded-lg bg-terminal-bg-alt border border-terminal-border">
                <Image
                  src={personalInfo.profileImage}
                  alt={postData.author}
                  width={64}
                  height={64}
                  className="rounded-lg object-cover"
                />
                <div>
                  <h4 className="font-semibold text-terminal-green">
                    {postData.author}
                  </h4>
                  <p className="text-sm text-terminal-muted mt-1">
                    {personalInfo.title} writing about software, developer
                    tools and the web.
                  </p>
                </div>
              </div>
            </div>

            <Link href="/blog" className="inline-flex items-center gap-2 text-terminal-muted hover:text-terminal-green transition-colors py-1 mt-8 font-mono text-sm">
              <ArrowLeft size={16} /> <span>cd ~/blogs</span>
            </Link>
          </article>
        </div>

        {/* desktop sidebar */}
        <aside className="hidden lg:block">
          <div className="sticky top-20">
            <TableOfContents headings={headings} className="bg-terminal-bg-alt p-4 rounded-lg border border-terminal-border" />
          </div>
        </aside>
      </div>
    </div>
  );
}
