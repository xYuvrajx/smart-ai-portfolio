import { getSortedPostsData } from "@/utils/markdown";
import { Metadata } from "next";
import BlogList from "../../components/blog/BlogList";
import { seoConfig } from "@/config";

const title = "Blog";
const description = "Articles about web development, AI, and software engineering by Yuvraj.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/blog" },
  openGraph: {
    type: "website",
    siteName: seoConfig.siteName,
    title,
    description,
    url: "/blog",
    images: seoConfig.openGraph.images,
  },
  twitter: { card: "summary_large_image", title, description, images: seoConfig.twitter.images },
};

export default async function BlogPage() {
  const posts = await getSortedPostsData();

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 pb-20">
      <div className="mb-8">
        <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
          Blog
        </h1>
        <p className="text-terminal-muted max-w-2xl">
          Thoughts on web development, AI/ML, and building software that matters.
        </p>
      </div>

      <BlogList posts={posts} />
    </div>
  );
}
