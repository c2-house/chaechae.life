import { ChevronDown } from 'lucide-react';
import ResponsiveAds from '@/components/AdSense/ResponsiveAds';
import InarticleAds from '@/components/AdSense/InarticleAds';
import SideStickyAds from '@/components/AdSense/SideStickyAds';
import styles from '@/components/Tools/Tools.module.css';
import type { Tool } from '@/constants/tools';

export type Guide = {
  title: string;
  description: string;
  keywords: string[];
  instructions: { heading: string; steps: string[] };
  example: { heading: string; paragraphs: string[] };
  faqs: { question: string; answer: string }[];
};

export function ToolGuide({
  tool,
  guide,
  children,
}: {
  tool: Tool;
  guide: Guide;
  children: React.ReactNode;
}) {
  const site = 'https://chaechae.life';
  const url = site + tool.path;
  const schema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebApplication',
        '@id': url + '#app',
        name: tool.title,
        url,
        description: guide.description,
        applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'Any',
        inLanguage: 'ko-KR',
        isAccessibleForFree: true,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'KRW' },
      },
      {
        '@type': 'FAQPage',
        '@id': url + '#faq',
        about: { '@id': url + '#app' },
        mainEntity: guide.faqs.map(({ question, answer }) => ({
          '@type': 'Question',
          name: question,
          acceptedAnswer: { '@type': 'Answer', text: answer },
        })),
      },
      {
        '@type': 'BreadcrumbList',
        '@id': url + '#breadcrumb',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: '채채라이프', item: site },
          { '@type': 'ListItem', position: 2, name: '도구함', item: site + '/tools' },
          { '@type': 'ListItem', position: 3, name: tool.title, item: url },
        ],
      },
    ],
  };

  return (
    <div className={styles.toolLayout}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }}
      />
      <div className={styles.toolMain}>
        {children}
        <aside className={styles.adSlot} aria-label="광고">
          <ResponsiveAds format="horizontal" />
        </aside>
        <div className={styles.guide}>
          <section aria-labelledby="guide-instructions">
            <h2 className={styles.guideTitle} id="guide-instructions">
              {guide.instructions.heading}
            </h2>
            <ol className={styles.guideSteps}>
              {guide.instructions.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </section>
          <section aria-labelledby="guide-example">
            <h2 className={styles.guideTitle} id="guide-example">
              {guide.example.heading}
            </h2>
            {guide.example.paragraphs.map((text) => (
              <p key={text} className={styles.guideParagraph}>
                {text}
              </p>
            ))}
          </section>
          <aside aria-label="광고">
            <InarticleAds />
          </aside>
          <section aria-labelledby="guide-faq" id="faq">
            <h2 className={styles.guideTitle} id="guide-faq">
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
        </div>
      </div>
      <aside className={styles.sideAd} aria-label="광고">
        <SideStickyAds />
      </aside>
    </div>
  );
}
