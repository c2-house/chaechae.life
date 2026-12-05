import Link from 'next/link';
import {
  ArrowUpRight,
  CalendarDays,
  Dices,
  Film,
  Globe,
  ImageDown,
  ShieldCheck,
  Tags,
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
  '랜덤 추첨, 조 편성, 스톱워치, 날짜·시간 계산, 단가 비교, 사진 압축과 개인정보 지우기, 영상 프레임 저장을 브라우저에서 무료로 할 수 있어요.';

export const metadata = toolboxMetadata(
  '/tools',
  '무료 온라인 도구함 · 추첨, 날짜·시간 계산, 이미지·영상',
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
  'date-calculator': CalendarDays,
  'unit-price': Tags,
  'photo-privacy': ShieldCheck,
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
          경과 시간은 스톱워치로 측정하고, 여러 시간 기록은 시간 합산기로 더해요. 날짜 차이와 평일
          수는 디데이·날짜 계산기에서, 다른 도시의 현지 시각은 세계 시간대 변환기에서 확인하세요.
        </p>
        <p className={styles.guideParagraph}>
          용량이 다른 묶음 상품 중 어느 쪽이 저렴한지 보려면 가격·용량 비교기에서 100g, 100mL, 개당
          가격을 비교하세요.
        </p>
        <p className={styles.guideParagraph}>
          사진 파일이 크면 이미지 크기·용량 줄이기를, 촬영 위치를 지우거나 얼굴을 가리려면 사진
          개인정보 지우기를 사용하세요. 영상 속 장면을 사진으로 남길 때는 영상 프레임 추출기를
          선택하세요.
        </p>
      </section>
      <ToolAd />
    </div>
  </main>
);

export default Page;
