import { MetadataRoute } from 'next';
import { allPosts, allProjects, postTags } from '@/lib/content';
import { authors, navLinks, templateGalleryUrl } from '@/constants/pages';
import { tools } from '@/constants/tools';
import { slugify, tagSlug } from '@/components/Blog/utils';

const sitemap = (): MetadataRoute.Sitemap => {
  const navbarPages = navLinks
    .filter((navLink) => !navLink.path.startsWith('http'))
    .map((navLink) => ({
      url: `https://chaechae.life${navLink.path}`,
      lastModified: new Date(),
    }));

  const projects = allProjects.map((project) => ({
    url: `https://chaechae.life/projects/${project.name}`,
    lastModified: new Date(),
  }));

  const toolPages = [
    { url: 'https://chaechae.life/tools' },
    ...tools.map((tool) => ({
      url: `https://chaechae.life${tool.path}`,
    })),
  ];

  const posts = allPosts.map((post) => ({
    url: `https://chaechae.life/blog/${post.slug}`,
    lastModified: new Date(post.date),
  }));

  const tagPages = postTags.map((tag) => ({
    url: `https://chaechae.life/blog/tag/${tagSlug(tag)}`,
    lastModified: new Date(),
  }));

  const authorPages = authors.map((author) => ({
    url: `https://chaechae.life/blog/author/${slugify(author)}`,
    lastModified: new Date(),
  }));

  return [
    {
      url: 'https://chaechae.life',
      lastModified: new Date(),
    },
    ...navbarPages,
    { url: templateGalleryUrl },
    ...projects,
    ...toolPages,
    ...posts,
    ...tagPages,
    ...authorPages,
  ];
};

export default sitemap;
