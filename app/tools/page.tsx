import Link from 'next/link';
import {
  ArrowUpRight,
  Armchair,
  CalendarCheck,
  FileSpreadsheet,
  FileDiff,
  FilePlus2,
  Scissors,
  GalleryHorizontalEnd,
  Crop,
  Clapperboard,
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
  '교실 자리 배치부터 영업일 계산, CSV 엑셀 변환, PDF 합치기와 분할, 사진·동영상 편집까지 브라우저에서 바로 쓸 수 있는 무료 도구를 모았어요.';

export const metadata = toolboxMetadata(
  '/tools',
  '무료 온라인 도구함 · 추첨, 날짜 계산, PDF·CSV, 이미지·영상',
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
  'random-seats': Armchair,
  'business-day-calculator': CalendarCheck,
  'csv-to-excel': FileSpreadsheet,
  'text-diff': FileDiff,
  'pdf-merge': FilePlus2,
  'pdf-split': Scissors,
  'image-merge': GalleryHorizontalEnd,
  'photo-size': Crop,
  'video-to-gif': Clapperboard,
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
          랜덤 조 편성기에서 팀을 나눈 뒤 자리 배치기로 조별 좌석표를 만들 수 있어요. 당첨자나 진행
          순서를 정할 때는 랜덤 추첨기를 쓰세요.
        </p>
        <p className={styles.guideParagraph}>
          운동이나 발표 시간을 구간별로 재려면{' '}
          <Link href="/tools/stopwatch">전체화면 스톱워치</Link>를, 여러 기록을 더하려면 시간
          합산기를 쓰세요. 다른 도시의 현지 시각은 세계 시간대 변환기에서 확인해요.
        </p>
        <p className={styles.guideParagraph}>
          두 날짜 사이의 평일 수는 날짜 계산기에서, 공휴일과 직접 정한 휴무일을 뺀 마감일은 영업일
          계산기에서 확인하세요.
        </p>
        <p className={styles.guideParagraph}>
          주문번호가 긴 CSV는 엑셀로 변환하고, 공지문에서 달라진 숫자와 링크는 텍스트 비교기로
          찾아요. PDF는 여러 파일에서 원하는 쪽을 골라 합치거나 일정한 쪽수로 나눌 수 있어요.
        </p>
        <p className={styles.guideParagraph}>
          용량이 다른 묶음 상품 중 어느 쪽이 저렴한지 보려면 가격·용량 비교기에서 100g, 100mL, 개당
          가격을 비교하세요.
        </p>
        <p className={styles.guideParagraph}>
          공유할 사진의 위치 정보와 얼굴은{' '}
          <Link href="/tools/photo-privacy">사진 개인정보 지우기</Link>로 처리하세요. 사진을 한
          장으로 합치거나 파일 용량을 줄일 수 있고 제출용 사진은 규격에 맞춰 자를 수 있어요.
          동영상은 원하는 장면을 PNG로 추출하거나 짧은 구간을 GIF로 만들 수 있어요.
        </p>
      </section>
      <ToolAd />
    </div>
  </main>
);

export default Page;
