import { Metadata } from 'next';
import { title, openGraph } from '@/app/shared-metadata';
import { stopwatchDescription as description, stopwatchTitle } from './content';

const ogTitle = `${stopwatchTitle} - ${title}`;

export const metadata: Metadata = {
  // The root title template doesn't reach this nested segment, so set the full title.
  title: { absolute: ogTitle },
  description,
  keywords: [
    '스톱워치',
    '온라인 스톱워치',
    '전체화면 스톱워치',
    '큰 글씨 스톱워치',
    '랩타임',
    '구간 기록',
    '스톱워치 단축키',
    '발표 연습 타이머',
  ],
  alternates: { canonical: '/tools/stopwatch' },
  openGraph: {
    ...openGraph,
    title: ogTitle,
    description,
    url: '/tools/stopwatch',
  },
  twitter: {
    title: ogTitle,
    description,
    card: 'summary_large_image',
  },
};

const Layout = ({ children }: { children: React.ReactNode }) => children;

export default Layout;
