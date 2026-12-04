import Link from 'next/link';
import { ArrowLeft, ChevronDown } from 'lucide-react';
import CollectionHeading from '@/components/Layout/CollectionHeading';
import collection from '@/components/Layout/CollectionPage.module.css';
import Stopwatch from '@/components/Tools/Stopwatch';
import ResponsiveAds from '@/components/AdSense/ResponsiveAds';
import InarticleAds from '@/components/AdSense/InarticleAds';
import SideStickyAds from '@/components/AdSense/SideStickyAds';
import styles from '@/components/Tools/Tools.module.css';
import { faqs, shortcuts, stopwatchDescription, useCases } from './content';

const siteUrl = 'https://chaechae.life';
const pageUrl = `${siteUrl}/tools/stopwatch`;

const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebApplication',
      '@id': `${pageUrl}#app`,
      name: '채채라이프 온라인 스톱워치',
      url: pageUrl,
      description: stopwatchDescription,
      applicationCategory: 'UtilitiesApplication',
      operatingSystem: 'Any (웹 브라우저)',
      inLanguage: 'ko-KR',
      isAccessibleForFree: true,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'KRW' },
      featureList: [
        '전체화면 큰 글씨 표시',
        '랩타임 · 구간 기록',
        '키보드 단축키',
        '설치 및 가입 불필요',
      ],
    },
    {
      '@type': 'FAQPage',
      '@id': `${pageUrl}#faq`,
      mainEntity: faqs.map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: { '@type': 'Answer', text: faq.answer },
      })),
    },
    {
      '@type': 'BreadcrumbList',
      '@id': `${pageUrl}#breadcrumb`,
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: '채채라이프', item: siteUrl },
        { '@type': 'ListItem', position: 2, name: '도구함', item: `${siteUrl}/tools` },
        { '@type': 'ListItem', position: 3, name: '스톱워치', item: pageUrl },
      ],
    },
  ],
};

const Page = () => (
  <main className={collection.page}>
    <script
      type="application/ld+json"
      // Escape "<" so the JSON can never close the script tag.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
    />
    <Link href="/tools" className={styles.backLink}>
      <ArrowLeft size={18} aria-hidden="true" /> 도구함
    </Link>
    <CollectionHeading
      label="STOPWATCH"
      title="전체화면 온라인 스톱워치"
      description="설치 없이 바로 쓰는 무료 스톱워치예요. 랩타임 기록과 큰 글씨 전체화면, 키보드 단축키를 지원해요."
    />
    <div className={styles.toolLayout}>
      <div className={styles.toolMain}>
        <Stopwatch />

        {/* Kept well below the controls to avoid accidental clicks. */}
        <aside className={styles.adSlot} aria-label="광고">
          <ResponsiveAds format="horizontal" />
        </aside>

        <div className={styles.guide}>
          <section aria-labelledby="stopwatch-shortcuts">
            <h2 id="stopwatch-shortcuts" className={styles.guideTitle}>
              키보드 단축키
            </h2>
            <dl className={styles.shortcuts}>
              {shortcuts.map((shortcut) => (
                <div key={shortcut.key} className={styles.shortcut}>
                  <dt>
                    <kbd>{shortcut.key}</kbd>
                  </dt>
                  <dd>{shortcut.action}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section aria-labelledby="stopwatch-usecases">
            <h2 id="stopwatch-usecases" className={styles.guideTitle}>
              이럴 때 쓰기 좋아요
            </h2>
            <ul className={styles.useCases}>
              {useCases.map((useCase) => (
                <li key={useCase.title} className={styles.useCase}>
                  <h3>{useCase.title}</h3>
                  <p>{useCase.description}</p>
                </li>
              ))}
            </ul>
          </section>

          <aside aria-label="광고">
            <InarticleAds />
          </aside>

          <section aria-labelledby="stopwatch-faq">
            <h2 id="stopwatch-faq" className={styles.guideTitle}>
              자주 묻는 질문
            </h2>
            <div className={styles.faqList}>
              {faqs.map((faq) => (
                <details key={faq.question} className={styles.faq}>
                  <summary>
                    <h3>{faq.question}</h3>
                    <ChevronDown size={20} aria-hidden="true" className={styles.faqIcon} />
                  </summary>
                  <p>{faq.answer}</p>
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
  </main>
);

export default Page;
