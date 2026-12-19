import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight, Heart } from 'lucide-react';
import styles from './Home.module.css';

const Hero = () => {
  return (
    <section className={styles.hero} aria-labelledby="home-title">
      <div className={styles.heroCopy}>
        <p className={styles.eyebrow}>
          CHAECHAE <span>/</span> EKO & mingke
        </p>
        <h1 id="home-title">
          <span>만들고, 놀고,</span>
          <span>기록하는 채채라이프</span>
        </h1>
        <p className={styles.heroDescription}>
          개발자 부부 채채가 만드는 서비스, 게임, 그리고 기록
        </p>
        <Link href="/projects" className={styles.primaryButton}>
          프로젝트 둘러보기 <ArrowUpRight size={21} aria-hidden="true" />
        </Link>
      </div>
      <div className={styles.heroArt} aria-label="분홍색 로봇 EKO와 민트색 로봇 mingke">
        <p className={styles.heroNote}>
          좋은 걸<br />
          같이 만들어가요! <Heart size={17} fill="currentColor" aria-hidden="true" />
        </p>
        <div className={styles.heroBubble}>
          코드도,
          <br />
          일상도,
          <br />
          언제나 함께!
        </div>
        <span className={`${styles.confetti} ${styles.pinkConfetti}`} aria-hidden="true" />
        <span className={`${styles.confetti} ${styles.tealConfetti}`} aria-hidden="true" />
        <Image
          src="/images/avatar/eko-1.webp"
          alt=""
          width={512}
          height={512}
          sizes="(max-width: 760px) 60vw, 330px"
          className={styles.heroEko}
          priority
        />
        <Image
          src="/images/avatar/mingke-1.webp"
          alt=""
          width={512}
          height={512}
          sizes="(max-width: 760px) 60vw, 330px"
          className={styles.heroMingke}
          priority
        />
        <Link href="/tools" className={styles.toolbox} aria-label="나만의 도구함 열기">
          <svg viewBox="0 0 120 96" aria-hidden="true" className={styles.toolboxArt}>
            <ellipse cx="60" cy="90" rx="46" ry="4" fill="#dcd9f2" />
            <g className={styles.toolboxTools}>
              <rect x="34" y="22" width="7" height="30" rx="3" fill="#b9c3cf" stroke="#234a57" strokeWidth="3" />
              <path d="M30 20a8 8 0 0 1 15 0l-4 4h-7z" fill="#b9c3cf" stroke="#234a57" strokeWidth="3" strokeLinejoin="round" />
              <rect x="74" y="18" width="7" height="34" rx="3" fill="#ff6596" stroke="#234a57" strokeWidth="3" />
              <rect x="72" y="12" width="11" height="8" rx="2" fill="#00b7ba" stroke="#234a57" strokeWidth="3" />
            </g>
            <rect x="16" y="42" width="88" height="44" rx="8" fill="#ff9f5a" stroke="#234a57" strokeWidth="4" />
            <rect x="22" y="50" width="76" height="5" rx="2.5" fill="#ffc285" />
            <g className={styles.toolboxLid}>
              <path d="M46 30v-7a6 6 0 0 1 6-6h16a6 6 0 0 1 6 6v7" fill="none" stroke="#234a57" strokeWidth="5" strokeLinecap="round" />
              <rect x="12" y="29" width="96" height="17" rx="6" fill="#ffb36b" stroke="#234a57" strokeWidth="4" />
              <rect x="52" y="38" width="16" height="13" rx="3" fill="#ffe3a3" stroke="#234a57" strokeWidth="3" />
            </g>
          </svg>
        </Link>
        <p className={styles.ekoLabel}>
          <strong>EKO</strong>
          <span>Frontend</span>
        </p>
        <p className={styles.mingkeLabel}>
          <strong>mingke</strong>
          <span>Backend</span>
        </p>
      </div>
    </section>
  );
};

export default Hero;
