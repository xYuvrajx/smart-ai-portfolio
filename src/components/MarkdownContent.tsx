"use client"

import React, { useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/cjs/styles/prism';
import remarkGfm from 'remark-gfm';
import { Components } from 'react-markdown';

interface MarkdownContentProps {
  content: string;
}

const MarkdownContent: React.FC<MarkdownContentProps> = ({ content }) => {
  // heading ids for the table of contents
  useEffect(() => {
    const article = document.querySelector('article .prose');
    if (!article) return;

    const headings = article.querySelectorAll('h1, h2, h3, h4, h5, h6');
    headings.forEach(heading => {
      if (!heading.id) {
        const id = heading.textContent?.toLowerCase().replace(/\s+/g, '-').replace(/[^\w-]/g, '') || '';
        heading.id = id;
      }
    });
  }, [content]);

  const components: Components = {
    code({ node, className, children, ...props }) {
      const match = /language-(\w+)/.exec(className || '');
      const isInline = !className || !match;
      
      return isInline ? (
        <code className="bg-gray-800 text-gray-200 rounded px-1 py-0.5 before:content-none after:content-none" {...props}>
          {children}
        </code>
      ) : (
        <div className="rounded-md overflow-auto max-w-full">
          <SyntaxHighlighter
            style={oneDark}
            language={match[1]}
            customStyle={{
              margin: 0,
              borderRadius: '0.375rem',
              background: '#1e1e1e',
            }}
            codeTagProps={{ style: { background: 'transparent' } }}
          >
            {String(children).replace(/\n$/, '')}
          </SyntaxHighlighter>
        </div>
      );
    },
    h1: ({ node, ...props }) => <h1 className="text-4xl font-bold my-6" {...props} />,
    h2: ({ node, ...props }) => <h2 className="text-xl md:text-2xl lg:text-3xl font-semibold my-5" {...props} />,
    h3: ({ node, ...props }) => <h3 className="text-lg md:text-xl lg:text-2xl font-semibold my-4" {...props} />,
    p: ({ node, ...props }) => <p className="my-4 leading-relaxed" {...props} />,
    ul: ({ node, ...props }) => <ul className="list-disc pl-6 my-4 space-y-2" {...props} />,
    ol: ({ node, ...props }) => <ol className="list-decimal pl-6 my-4 space-y-2" {...props} />,
    li: ({ node, ...props }) => <li className="pl-2" {...props} />,
    a: ({ node, ...props }) => <a className="text-blue-600 hover:underline" {...props} />,
    blockquote: ({ node, ...props }) => (
      <blockquote className="border-l-4 border-gray-300 pl-4 italic my-4 [&_p]:before:content-none [&_p]:after:content-none" {...props} />
    ),
    pre: ({ node, ...props }) => (
      <pre className="my-4 p-0 bg-transparent" {...props} />
    ),
    table: ({ node, ...props }) => (
      <div className="overflow-x-auto my-4">
        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700" {...props} />
      </div>
    ),
    thead: ({ node, ...props }) => (
      <thead className="bg-gray-100 dark:bg-gray-800 [&:not(:has(th:not(:empty)))]:hidden" {...props} />
    ),
    tbody: ({ node, ...props }) => (
      <tbody className="divide-y divide-gray-200 dark:divide-gray-700" {...props} />
    ),
    tr: ({ node, ...props }) => (
      <tr {...props} />
    ),
    th: ({ node, ...props }) => (
      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider" {...props} />
    ),
    td: ({ node, ...props }) => (
      <td className="px-4 py-3 align-top" {...props} />
    ),
  };

  return (
    <div className="prose dark:prose-invert max-w-none">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {content}
      </ReactMarkdown>
    </div>
  );
};

export default MarkdownContent;