import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { openGraph, title } from '@/app/shared-metadata';
import collection from '@/components/Layout/CollectionPage.module.css';
import form from '@/components/Tools/ToolForms.module.css';
import styles from '@/components/Tools/Tools.module.css';
import type { Tool } from '@/constants/tools';
import { ToolGuide, type Guide } from './tool-guide';

export function toolboxMetadata(path: string, name: string, description: string): Metadata {
  const pageTitle = `${name} - ${title}`;

  return {
    title: { absolute: pageTitle },
    description,
    alternates: { canonical: path },
    openGraph: { ...openGraph, title: pageTitle, description, url: path },
    twitter: {
      title: pageTitle,
      description,
      card: 'summary_large_image',
      images: openGraph.images,
    },
  };
}

export function toolMetadata(tool: Tool, guide: Guide): Metadata {
  return toolboxMetadata(tool.path, guide.title, guide.description);
}

export function ToolPage({
  tool,
  guide,
  children,
}: {
  tool: Tool;
  guide: Guide;
  children: React.ReactNode;
}) {
  return (
    <main className={collection.page}>
      <Link href="/tools" className={`${styles.backLink} ${form.backLink}`}>
        <ArrowLeft size={18} aria-hidden="true" /> 도구함
      </Link>
      <header className={collection.heading}>
        <h1 className={collection.title}>{guide.heading ?? tool.title}</h1>
        <p className={collection.description}>{guide.description}</p>
      </header>
      {children}
      <ToolGuide tool={tool} guide={guide} />
    </main>
  );
}
