import Link from "next/link";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Page not found",
};

export default function NotFound() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-20 font-mono">
      <p className="text-sm text-terminal-muted mb-4">
        cat: no such file or directory
      </p>
      <h1 className="text-2xl md:text-3xl font-bold text-terminal-text mb-8">
        Page not found
      </h1>
      <div className="flex gap-6 text-sm">
        <Link href="/" className="py-1 text-terminal-green hover:underline">
          cd ~
        </Link>
        <Link href="/blog" className="py-1 text-terminal-green hover:underline">
          cd ~/blogs
        </Link>
      </div>
    </div>
  );
}
