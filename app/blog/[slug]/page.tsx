import { notFound } from 'next/navigation';
import { allPosts } from '@/lib/content';
import Post from '@/components/Blog/Post';
import PostNavigation from '@/components/Blog/PostNavigation';
import Comments from '@/components/Blog/Comments';
import { BlogFilters } from '@/components/Layout/Sidebar';
import ReadingLayout from '@/components/Blog/ReadingLayout';
import ResponsiveAds from '@/components/AdSense/ResponsiveAds';

interface Props {
  params: Promise<{ slug: string }>;
}

export const generateStaticParams = async () => {
  return allPosts.map((post) => ({ slug: post.slug }));
};

const PostPage = async ({ params }: Props) => {
  const { slug } = await params;
  const posts = [...allPosts].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
  );
  const currentIndex = posts.findIndex((post) => post.slug === slug);
  const post = posts[currentIndex];

  if (!post) notFound();

  return (
    <ReadingLayout key={post.slug} filters={<BlogFilters />}>
      <section className="py-5">
        <Post post={post} />
        <PostNavigation allPosts={posts} currentIndex={currentIndex} />
        <Comments />
      </section>
      <ResponsiveAds />
    </ReadingLayout>
  );
};

export default PostPage;
