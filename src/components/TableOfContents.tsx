"use client"

import React, { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';
import { ChevronDown, ChevronUp } from 'lucide-react';
import type { Heading } from '@/utils/markdown';

interface TableOfContentsProps {
  headings: Heading[];
  className?: string;
}

export default function TableOfContents({ headings, className }: TableOfContentsProps) {
  const [activeId, setActiveId] = useState<string>('');
  const [isCollapsed, setIsCollapsed] = useState(false);

  useEffect(() => {
    const updateActive = () => {
      const passed = headings.filter(({ id }) => {
        const element = document.getElementById(id);
        return element && element.getBoundingClientRect().top <= 180;
      });
      setActiveId(passed.at(-1)?.id ?? '');
    };

    updateActive();
    window.addEventListener('scroll', updateActive);
    return () => window.removeEventListener('scroll', updateActive);
  }, [headings]);

  if (headings.length === 0) {
    return null;
  }

  return (
    <div className={cn('table-of-contents', className)}>
      <div 
        className="flex items-center justify-between cursor-pointer pb-2 border-b border-gray-200 dark:border-gray-700"
        onClick={() => setIsCollapsed(!isCollapsed)}
      >
        <h2 className="text-lg font-semibold">Table of Contents</h2>
        <button className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200">
          {isCollapsed ? <ChevronDown size={18} /> : <ChevronUp size={18} />}
        </button>
      </div>
      
      {!isCollapsed && (
        <nav className="text-sm mt-2 max-h-[calc(100vh-200px)] overflow-y-auto">
          <ul className="space-y-1">
            {headings.map((heading) => (
              <li 
                key={heading.id}
                className="transition-colors duration-200 py-0.5 text-sm ml-2"
              >
                <a
                  href={`#${heading.id}`}
                  className={cn(
                    'block hover:text-blue-600 dark:hover:text-blue-400 text-xs truncate group relative',
                    activeId === heading.id ? 'text-blue-600 dark:text-blue-400 font-medium' : 'text-gray-700 dark:text-gray-300'
                  )}
                  onClick={(e) => {
                    e.preventDefault();
                    document.getElementById(heading.id)?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  title={heading.text}
                >
                  <span>{heading.text}</span>
                  <span className="absolute left-0 top-full bg-gray-800 text-white text-xs rounded py-1 px-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 z-10 pointer-events-none w-48 whitespace-normal">
                    {heading.text}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </div>
  );
}
