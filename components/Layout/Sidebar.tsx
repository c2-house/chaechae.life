import { postTags } from '@/lib/content';
import { TagNavbar } from '@/components/Blog/Tags';
import SearchForm from '@/components/Blog/SearchForm';

interface Props {
  currentTab?: string;
  query?: string;
}

export function BlogFilters({ currentTab, query }: Props) {
  return (
    <>
      <div className="mb-4">
        <SearchForm query={query} />
      </div>
      <TagNavbar tags={postTags} currentTab={currentTab} />
    </>
  );
}

export default function Sidebar(props: Props) {
  return (
    <aside className="no-scrollbar top-[88px] hidden max-h-[calc(100dvh-112px)] w-[240px] shrink-0 overflow-y-auto rounded-xl border p-4 lg:sticky lg:block">
      <BlogFilters {...props} />
    </aside>
  );
}
