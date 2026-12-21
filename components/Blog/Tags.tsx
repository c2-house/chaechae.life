import Link from 'next/link';
import { Check } from 'lucide-react';
import { tagLabel, tagSlug } from './utils';
import styles from './PostList.module.css';

export const Tags = ({ tags, addLink = true }: { tags: string[] | null; addLink?: boolean }) => {
  if (!tags || tags.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-x-2 gap-y-1.5 text-xs text-slate-700 sm:text-sm">
      {tags.map((tag) =>
        addLink ? (
          <Link
            key={tag}
            href={`/blog/tag/${tagSlug(tag)}`}
            className="not-prose rounded-full bg-slate-200/60 px-2 py-0.5 hover:bg-indigo-100 focus-visible:outline-indigo-600"
          >
            {tagLabel(tag)}
          </Link>
        ) : (
          <span key={tag} className="not-prose rounded-full bg-slate-200/60 px-2 py-0.5 sm:px-3">
            {tag}
          </span>
        ),
      )}
    </div>
  );
};

interface NavigationProps {
  tags: string[];
  currentTab?: string;
  mobile?: boolean;
}

export function TagNavbar({ tags, currentTab, mobile }: NavigationProps) {
  return (
    <nav aria-label="글 태그">
      <ul className={mobile ? styles.mobileTags : styles.sidebarTags}>
        {['전체글', ...tags].map((tag) => {
          const slug = tagSlug(tag);
          const selected = currentTab === slug;
          return (
            <li key={slug}>
              <Link
                href={tag === '전체글' ? '/blog' : `/blog/tag/${slug}`}
                aria-current={selected ? 'page' : undefined}
                prefetch={false}
              >
                {mobile && selected && <Check size={15} strokeWidth={3} aria-hidden />}
                {tag}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
