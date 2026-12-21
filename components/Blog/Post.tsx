import Image from 'next/image';
import dayjs from 'dayjs';
import { imageSize } from '@/lib/imageSize';
import type { Post } from '@/lib/content';
import { loadPostBody } from '@/lib/mdx';
import { mdxComponents } from '@/mdx-components';
import { Tags } from './Tags';
import InarticleAds from '../AdSense/InarticleAds';

const Post = async ({ post }: { post: Post }) => {
  const Body = await loadPostBody(post.source);

  return (
    <article className="prose prose-slate mx-auto py-6 [overflow-wrap:anywhere] lg:prose-lg prose-figcaption:text-sm md:py-10">
      <header>
        <h1>{post.title}</h1>
        <time
          className="mb-4 block text-sm text-slate-500"
          dateTime={dayjs(post.date).format('YYYY-MM-DD')}
        >
          {dayjs(post.date).format('YYYY년 M월 D일')}
        </time>
        <Tags tags={post.tags} />
      </header>
      <hr className="not-prose my-8 lg:my-10" />
      <Image
        src={post.image}
        alt={post.title}
        {...imageSize(post.image)}
        className="h-auto w-full"
      />
      <InarticleAds />
      <section>
        <Body components={mdxComponents} />
      </section>
      <InarticleAds />
    </article>
  );
};

export default Post;
