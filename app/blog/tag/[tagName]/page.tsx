import { notFound } from 'next/navigation';
import { allPosts, postTags } from '@/lib/content';
import { resolveTag, tagSlug } from '@/components/Blog/utils';
import PostList from '@/components/Blog/PostList';
import Sidebar from '@/components/Layout/Sidebar';
import ResponsiveAds from '@/components/AdSense/ResponsiveAds';
import CollectionHeading from '@/components/Layout/CollectionHeading';
import styles from '@/components/Layout/CollectionPage.module.css';

interface Props {
  params: Promise<{ tagName: string }>;
  searchParams: Promise<{ page?: string }>;
}

const TagPage = async ({ params, searchParams }: Props) => {
  const { tagName } = await params;
  const { page } = await searchParams;
  const match = resolveTag(tagName, postTags);
  if (!match) notFound();
  const { slug, label: currentTag } = match;
  const posts = allPosts
    .filter((post) => post.tags.some((tag) => tagSlug(tag) === slug))
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return (
    <main className={styles.page}>
      <CollectionHeading
        label="TECH"
        title="기술 노트"
        description="개발하며 배우고, 정리한 것을 나눕니다."
      />
      <div className={styles.blogLayout}>
        <Sidebar currentTab={slug} />
        <section className={styles.posts}>
          <PostList posts={posts} page={page} countLabel={currentTag} currentTab={slug} />
          <ResponsiveAds />
        </section>
      </div>
    </main>
  );
};

export default TagPage;
