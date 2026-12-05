import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { openGraph, title } from '@/app/shared-metadata';
import collection from '@/components/Layout/CollectionPage.module.css';
import form from '@/components/Tools/ToolForms.module.css';
import styles from '@/components/Tools/Tools.module.css';
import type { Tool } from '@/constants/tools';
import { ToolGuide, type Guide } from './tool-guide';

export function toolMetadata(tool: Tool, guide?: Guide): Metadata {
  const pageTitle = `${guide?.title ?? tool.title} - ${title}`;
  const description = guide?.description ?? tool.description;

  return {
    title: { absolute: pageTitle },
    description,
    keywords: guide?.keywords,
    alternates: { canonical: tool.path },
    openGraph: { ...openGraph, title: pageTitle, description, url: tool.path },
    twitter: { title: pageTitle, description, card: 'summary_large_image' },
  };
}

export function ToolPage({
  tool,
  guide,
  children,
}: {
  tool: Tool;
  guide?: Guide;
  children: React.ReactNode;
}) {
  return (
    <main className={collection.page}>
      <Link href="/tools" className={`${styles.backLink} ${form.backLink}`}>
        <ArrowLeft size={18} aria-hidden="true" /> 도구함
      </Link>
      <header className={collection.heading}>
        <h1 className={collection.title}>{tool.title}</h1>
        <p className={collection.description}>{guide?.description ?? tool.description}</p>
      </header>
      {guide ? (
        <ToolGuide tool={tool} guide={guide}>
          {children}
        </ToolGuide>
      ) : (
        children
      )}
    </main>
  );
}
