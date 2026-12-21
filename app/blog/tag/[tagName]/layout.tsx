import { Metadata, ResolvingMetadata } from 'next';
import { openGraph, title as baseTitle } from '@/app/shared-metadata';
import { notFound } from 'next/navigation';
import { postTags } from '@/lib/content';
import { resolveTag } from '@/components/Blog/utils';

interface Props {
  params: Promise<{ tagName: string }>;
}

export const generateMetadata = async (
  { params }: Props,
  parent: ResolvingMetadata,
): Promise<Metadata> => {
  const { tagName } = await params;
  const match = resolveTag(tagName, postTags);
  if (!match) notFound();
  const { slug, label: tag } = match;
  const title = `${tag} - ${baseTitle}`;
  const description = (await parent).description || '';

  return {
    title,
    description,
    alternates: { canonical: `/blog/tag/${slug}` },
    openGraph: {
      ...openGraph,
      title,
      description,
      url: `/blog/tag/${slug}`,
    },
    twitter: {
      title,
      description,
      card: 'summary_large_image',
    },
  };
};

const Layout = ({ children }: { children: React.ReactNode }) => children;

export default Layout;
