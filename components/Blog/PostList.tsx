import clsx from 'clsx';
import type { BlogPost } from '@/lib/lifePosts';
import PostListItem from './PostListItem';
import BlogInfeedAds from '../AdSense/BlogInfeedAds';
import Pagination from './Pagination';
import Link from 'next/link';
import { postTags } from '@/lib/content';
import ListHeader from './ListHeader';
import styles from './PostList.module.css';

interface Props {
  posts: BlogPost[];
  page?: string;
  countLabel?: string;
  currentTab?: string;
  query?: string;
  showHeader?: boolean;
  showAds?: boolean;
}

const PostList = ({
  posts,
  page,
  countLabel,
  currentTab,
  query,
  showHeader = true,
  showAds = true,
}: Props) => {
  const postsPerPage = 10;
  const totalPages = Math.ceil(posts.length / postsPerPage);

  const requestedPage = Number(page);
  const currentPage =
    Number.isSafeInteger(requestedPage) && requestedPage > 0
      ? Math.min(requestedPage, totalPages || 1)
      : 1;
  const startIndex = (currentPage - 1) * postsPerPage;
  const endIndex = startIndex + postsPerPage;
  const currentPosts = posts.slice(startIndex, endIndex);

  return (
    <>
      {showHeader && (
        <ListHeader
          key={JSON.stringify([currentTab, query, page])}
          label={countLabel}
          count={posts.length}
          currentTab={currentTab}
          query={query}
          tags={postTags}
        />
      )}
      {posts.length === 0 && (
        <div className={styles.empty}>
          <p>{query ? '일치하는 글이 없습니다.' : '글이 없습니다.'}</p>
          {showHeader && <Link href="/blog">전체 글 보기</Link>}
        </div>
      )}
      <ul>
        {currentPosts.map((post, index) => (
          <li key={post.slug}>
            {showAds && index % 3 === 0 && index !== 0 && index !== 9 && (
              <div className="mb-6 border-b pb-6 md:mb-8 md:pb-8">
                <BlogInfeedAds />
              </div>
            )}
            <div
              className={clsx(
                'mb-6 pb-6 md:mb-8 md:pb-8',
                index !== currentPosts.length - 1 && 'border-b',
              )}
            >
              <PostListItem post={post} />
            </div>
          </li>
        ))}
      </ul>
      {posts.length > postsPerPage && (
        <Pagination currentPage={currentPage} totalPages={totalPages} />
      )}
    </>
  );
};

export default PostList;
