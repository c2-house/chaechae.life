import Link from 'next/link';
import { ArrowUpRight, Timer } from 'lucide-react';
import CollectionHeading from '@/components/Layout/CollectionHeading';
import collection from '@/components/Layout/CollectionPage.module.css';
import { tools } from '@/constants/tools';
import styles from '@/components/Tools/Tools.module.css';

const Page = () => (
  <main className={collection.page}>
    <CollectionHeading
      label="TOOLBOX"
      title="나만의 도구함"
      description="필요할 때 바로 꺼내 쓰는 작고 유용한 도구들을 모아뒀어요."
    />
    <ul className={styles.toolGrid}>
      {tools.map((tool) => (
        <li key={tool.name}>
          <Link href={tool.path} className={styles.toolCard}>
            <span className={styles.toolIcon} aria-hidden="true">
              <Timer size={28} />
            </span>
            <span className={styles.toolBody}>
              <strong>{tool.title}</strong>
              <span>{tool.description}</span>
            </span>
            <ArrowUpRight className={styles.toolArrow} size={22} aria-hidden="true" />
          </Link>
        </li>
      ))}
      <li className={styles.soonCard}>
        <span>더 많은 도구를 준비 중이에요</span>
      </li>
    </ul>
  </main>
);

export default Page;
