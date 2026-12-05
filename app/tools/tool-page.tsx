import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { openGraph, title } from '@/app/shared-metadata';
import collection from '@/components/Layout/CollectionPage.module.css';
import form from '@/components/Tools/ToolForms.module.css';
import styles from '@/components/Tools/Tools.module.css';
import type { Tool } from '@/constants/tools';

export function toolMetadata(tool: Tool): Metadata {
  const pageTitle = `${tool.title} - ${title}`;

  return {
    title: { absolute: pageTitle },
    description: tool.description,
    alternates: { canonical: tool.path },
    openGraph: { ...openGraph, title: pageTitle, description: tool.description, url: tool.path },
    twitter: { title: pageTitle, description: tool.description, card: 'summary_large_image' },
  };
}

export function ToolPage({ tool, children }: { tool: Tool; children: React.ReactNode }) {
  return (
    <main className={collection.page}>
      <Link href="/tools" className={`${styles.backLink} ${form.backLink}`}>
        <ArrowLeft size={18} aria-hidden="true" /> 도구함
      </Link>
      <header className={collection.heading}>
        <h1 className={collection.title}>{tool.title}</h1>
        <p className={collection.description}>{tool.description}</p>
      </header>
      {children}
    </main>
  );
}
