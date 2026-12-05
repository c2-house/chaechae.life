import Link from 'next/link';
import { ChevronDown } from 'lucide-react';
import ToolAd from '@/components/AdSense/ToolAd';
import styles from '@/components/Tools/Tools.module.css';
import { title as siteName } from '@/app/shared-metadata';
import { toolGroups, type Tool } from '@/constants/tools';

export type Guide = {
  title: string;
  heading?: string;
  description: string;
  instructions: { heading: string; steps: readonly string[] };
  example?: { heading: string; paragraphs: readonly string[] };
  shortcuts?: readonly { key: string; action: string }[];
  useCases?: readonly { title: string; description: string }[];
  faqs: readonly { question: string; answer: string }[];
};

export const siteUrl = 'https://chaechae.life';

export function ToolJsonLd({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }}
    />
  );
}

export function toolboxBreadcrumbs(tool?: Tool) {
  const trail = [
    { name: siteName, item: siteUrl },
    { name: '도구함', item: `${siteUrl}/tools` },
  ];
  if (tool) trail.push({ name: tool.title, item: `${siteUrl}${tool.path}` });

  return {
    '@type': 'BreadcrumbList',
    itemListElement: trail.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      ...item,
    })),
  };
}

export function ToolGuide({ tool, guide }: { tool: Tool; guide: Guide }) {
  const url = `${siteUrl}${tool.path}`;
  const related = toolGroups
    .find((group) => group.tools.some(({ path }) => path === tool.path))
    ?.tools.filter(({ path }) => path !== tool.path);

  return (
    <div className={styles.guide}>
      <ToolJsonLd
        data={{
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'WebApplication',
              '@id': `${url}#app`,
              name: guide.heading ?? tool.title,
              url,
              description: guide.description,
              applicationCategory: 'UtilitiesApplication',
              operatingSystem: 'Any',
              inLanguage: 'ko',
              isAccessibleForFree: true,
              offers: { '@type': 'Offer', price: 0, priceCurrency: 'KRW' },
            },
            toolboxBreadcrumbs(tool),
          ],
        }}
      />

      <section aria-labelledby="tool-instructions">
        <h2 className={styles.guideTitle} id="tool-instructions">
          {guide.instructions.heading}
        </h2>
        <ol className={styles.guideSteps}>
          {guide.instructions.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </section>

      {guide.shortcuts && (
        <section aria-labelledby="tool-shortcuts">
          <h2 className={styles.guideTitle} id="tool-shortcuts">
            키보드 단축키
          </h2>
          <dl className={styles.shortcuts}>
            {guide.shortcuts.map(({ key, action }) => (
              <div key={key} className={styles.shortcut}>
                <dt>
                  <kbd>{key}</kbd>
                </dt>
                <dd>{action}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <ToolAd />

      {guide.example && (
        <section aria-labelledby="tool-example">
          <h2 className={styles.guideTitle} id="tool-example">
            {guide.example.heading}
          </h2>
          {guide.example.paragraphs.map((text) => (
            <p key={text} className={styles.guideParagraph}>
              {text}
            </p>
          ))}
        </section>
      )}

      {guide.useCases && (
        <section aria-labelledby="tool-use-cases">
          <h2 className={styles.guideTitle} id="tool-use-cases">
            이럴 때 쓰기 좋아요
          </h2>
          <ul className={styles.useCases}>
            {guide.useCases.map(({ title, description }) => (
              <li key={title} className={styles.useCase}>
                <h3>{title}</h3>
                <p>{description}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="tool-questions" id="faq">
        <h2 className={styles.guideTitle} id="tool-questions">
          자주 묻는 질문
        </h2>
        <div className={styles.faqList}>
          {guide.faqs.map(({ question, answer }) => (
            <details key={question} className={styles.faq}>
              <summary>
                <h3>{question}</h3>
                <ChevronDown size={20} aria-hidden="true" className={styles.faqIcon} />
              </summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </section>

      {related && related.length > 0 && (
        <nav aria-labelledby="related-tools">
          <h2 className={styles.guideTitle} id="related-tools">
            함께 쓰는 도구
          </h2>
          <ul className={styles.relatedTools}>
            {related.map(({ path, title, description }) => (
              <li key={path}>
                <Link href={path}>{title}</Link>
                <p>{description}</p>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </div>
  );
}
