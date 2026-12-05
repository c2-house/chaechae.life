'use client';

import { useEffect, useRef, useState } from 'react';
import styles from '@/components/Tools/Tools.module.css';
import ResponsiveAds from './ResponsiveAds';

export default function ToolAd() {
  const slot = useRef<HTMLElement>(null);
  const [nearViewport, setNearViewport] = useState(false);

  useEffect(() => {
    const element = slot.current;
    if (!element) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setNearViewport(true);
        observer.disconnect();
      },
      { rootMargin: '0px 0px 160px' },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  if (process.env.NODE_ENV !== 'production' || !process.env.NEXT_PUBLIC_GOOGLE_ADSENSE_CLIENT_ID)
    return null;

  return (
    <aside ref={slot} className={styles.toolAd} aria-label="광고">
      <span className={styles.toolAdLabel}>광고</span>
      <div className={styles.toolAdSpace}>
        {nearViewport && <ResponsiveAds format="horizontal" fullWidthResponsive={false} />}
      </div>
    </aside>
  );
}
