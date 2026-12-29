import type { ReactNode } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { templateGalleryUrl } from '@/constants/pages';
import type { Project } from '@/lib/content';
import styles from './Projects.module.css';

type ProjectCardProps = {
  href: string;
  title: string;
  description: string;
  children: ReactNode;
};

const ProjectCard = ({ href, title, description, children }: ProjectCardProps) => {
  // The gallery is served outside the Next.js router, even on the same domain.
  const CardLink = href.startsWith('https://') ? 'a' : Link;

  return (
    <li className={`group ${styles.card}`}>
      <CardLink
        href={href}
        className="block h-full rounded-[inherit] focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-indigo-600 motion-reduce:hover:bg-indigo-100/40"
      >
        <article className="flex h-full flex-col p-5 lg:p-8">
          <header>
            <h2 className={styles.cardTitle}>{title}</h2>
            <p className={styles.cardDescription}>{description}</p>
            <hr className="my-3 lg:my-4" />
          </header>
          {children}
        </article>
      </CardLink>
    </li>
  );
};

export const TemplateGalleryCard = () => (
  <ProjectCard
    href={templateGalleryUrl}
    title="블로그 디자인 템플릿 모음"
    description="MDX 블로그 11종을 비교하고 내려받으세요."
  >
    <div className={styles.galleryPreview} aria-hidden="true">
      {['magazine', 'chaechae', 'grid'].map((theme) => (
        <Image
          key={theme}
          src={`${templateGalleryUrl}screens/${theme}-desktop.webp`}
          alt=""
          unoptimized
          width={1360}
          height={910}
        />
      ))}
    </div>
  </ProjectCard>
);

const ProjectListItem = ({ project }: { project: Project }) => (
  <ProjectCard
    href={`/projects/${project.name}`}
    title={project.title}
    description={project.description}
  >
    {project.mockupType === 'mobile' && (
      <Image
        src={`/images/projects/${project.name}/mockup.webp`}
        alt={project.title}
        width={200}
        height={405}
        className="mx-auto w-[47%] max-w-[260px] origin-top motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-[0.8]"
      />
    )}
    {project.mockupType === 'desktop' && (
      <Image
        src={`/images/projects/${project.name}/mockup.webp`}
        alt={project.title}
        width={400}
        height={228}
        className="my-auto w-full flex-1 flex-grow-0 origin-bottom motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-[0.9]"
      />
    )}
  </ProjectCard>
);

export default ProjectListItem;
