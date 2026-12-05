import Link from 'next/link';
import {
  ArrowUpRight,
  Dices,
  Film,
  Globe,
  ImageDown,
  Timer,
  TimerReset,
  Users,
} from 'lucide-react';
import CollectionHeading from '@/components/Layout/CollectionHeading';
import collection from '@/components/Layout/CollectionPage.module.css';
import ToolAd from '@/components/AdSense/ToolAd';
import { toolGroups, tools } from '@/constants/tools';
import styles from '@/components/Tools/Tools.module.css';
import { siteUrl, toolboxBreadcrumbs, ToolJsonLd } from './tool-guide';
import { toolboxMetadata } from './tool-page';

const description =
  '설치 없이 브라우저에서 쓰는 무료 도구함이에요. 랜덤 추첨과 조 편성, 온라인 스톱워치, 시간 계산, 사진 압축과 영상 프레임 저장 도구를 모았어요.';

export const metadata = toolboxMetadata(
  '/tools',
  '무료 온라인 도구함 · 추첨, 시간 계산, 이미지·영상',
  description,
);

const icons = {
  stopwatch: Timer,
  'image-resizer': ImageDown,
  'video-frame-extractor': Film,
  'random-groups': Users,
  'random-draw': Dices,
  'time-sum': TimerReset,
  'time-zone-converter': Globe,
};

const Page = () => (
  <main className={collection.page}>
    <ToolJsonLd
      data={{
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'CollectionPage',
            name: '나만의 도구함',
            url: `${siteUrl}/tools`,
            description,
            inLanguage: 'ko',
            mainEntity: {
              '@type': 'ItemList',
              itemListElement: tools.map((tool, index) => ({
                '@type': 'ListItem',
                position: index + 1,
                name: tool.title,
                url: `${siteUrl}${tool.path}`,
              })),
            },
          },
          toolboxBreadcrumbs(),
        ],
      }}
    />
    <CollectionHeading label="TOOLBOX" title="나만의 도구함" description={description} />
    <div className={styles.toolGroups}>
      {toolGroups.map((group) => (
        <section key={group.title}>
          <h2>{group.title}</h2>
          <ul className={styles.toolGrid}>
            {group.tools.map((tool) => {
              const Icon = icons[tool.name];

              return (
                <li key={tool.name}>
                  <Link href={tool.path} className={styles.toolCard}>
                    <span className={styles.toolIcon} aria-hidden="true">
                      <Icon size={28} />
                    </span>
                    <span className={styles.toolBody}>
                      <strong>{tool.title}</strong>
                      <span>{tool.description}</span>
                    </span>
                    <ArrowUpRight className={styles.toolArrow} size={22} aria-hidden="true" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
    <div className={styles.guide}>
      <section aria-labelledby="toolbox-chooser">
        <h2 className={styles.guideTitle} id="toolbox-chooser">
          어떤 도구를 쓰면 될까요?
        </h2>
        <p className={styles.guideParagraph}>
          명단을 여러 팀으로 나누려면 조 편성기를, 당첨자를 뽑거나 참가자 순서를 정하려면 랜덤
          추첨기를 사용하세요.
        </p>
        <p className={styles.guideParagraph}>
          경과 시간은 스톱워치로 측정하고, 이미 기록한 여러 시간은 시간 합산기로 더해요. 다른 도시의
          현지 시각이 필요하면 시간대 변환기를 사용하세요.
        </p>
        <p className={styles.guideParagraph}>
          사진 크기나 용량을 줄이려면 이미지 크기·용량 줄이기를, 영상 속 장면을 사진으로 남기려면
          영상 프레임 추출기를 선택하세요.
        </p>
      </section>
      <ToolAd />
    </div>
  </main>
);

export default Page;
