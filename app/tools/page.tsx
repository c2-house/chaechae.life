import Link from 'next/link';
import {
  ArrowUpRight,
  CalendarDays,
  ScanFace,
  Scale,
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
import { toolGroups } from '@/constants/tools';
import styles from '@/components/Tools/Tools.module.css';

const icons = {
  stopwatch: Timer,
  'date-calculator': CalendarDays,
  'unit-price': Scale,
  'photo-privacy': ScanFace,
  'image-resizer': ImageDown,
  'video-frame-extractor': Film,
  'random-groups': Users,
  'random-draw': Dices,
  'time-sum': TimerReset,
  'time-zone-converter': Globe,
};

const Page = () => (
  <main className={collection.page}>
    <CollectionHeading
      label="TOOLBOX"
      title="나만의 도구함"
      description="필요할 때 바로 꺼내 쓰는 작고 유용한 도구들을 모아뒀어요."
    />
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
  </main>
);

export default Page;
