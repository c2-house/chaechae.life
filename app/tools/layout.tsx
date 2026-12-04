import { Metadata } from 'next';
import { title, openGraph } from '@/app/shared-metadata';

const ogTitle = `도구함 - ${title}`;
const description = '일상에서 바로 쓰는 작고 유용한 도구들을 모아둔 채채의 도구함입니다.';

export const metadata: Metadata = {
  title: '도구함',
  description,
  openGraph: {
    ...openGraph,
    title: ogTitle,
    description,
    url: '/tools',
  },
  twitter: {
    title: ogTitle,
    description,
    card: 'summary_large_image',
  },
};

const Layout = ({ children }: { children: React.ReactNode }) => children;

export default Layout;
